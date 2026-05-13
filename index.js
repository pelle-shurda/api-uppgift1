const express = require ('express')
const mysql = require ('mysql2')
const app = express()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const jwtSecret = 'hemligt'

// kollar så att token är giltigt innan man får tillgången till skyddade routes
const checkAuth = (req, res, next) => {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
        return res.status(401).json({ error: 'Du behöver vara inloggad' })
    }

    jwt.verify(token, jwtSecret, (err, user) => {
        if (err) {
            return res.status(401).json({ error: 'Ogiltigt token' })
        }
        req.user = user
        next()
    })
}

// json från request body
app.use(express.json())

// ansluter till min databas
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'api-uppgift'
})

// kontrollcheck att anslutningen till databas fungerar
db.connect((err) => {
    if (err) {
        console.error('Kunde inte ansluta till databasen.', err)
        return

    }
    console.log('Ansluten till databasen!')
})

// det som visas på startsidan på min sida
app.get('/', (req, res) => {
    res.send(`
        <h1>Mitt API</h1>
        <h2>Routes</h2>
        <ul>
            <li>[*] <b>GET /users</b> - returnerar alla användare.</li>
            <li>[*] <b>GET /users/:id</b> - returnerar en user med specifikt id eller status 204 om användaren skulle saknas.</li>
            <li><b>POST /users</b> - skapar en ny användare. Accepterar JSON på formatet {"username": "unikt namn", "first_name": "", "last_name": ""}. username är obligatoriskt och ska vara unikt.</li>
            <li>[*] <b>PUT /users/:id</b> - uppdaterar en användare med specifikt id.</li>
            <li><b>POST /login</b> - loggar in en användare. Returnerar en JWT-token. Accepterar JSON på formatet {"username": "", "password": ""}.</li>
        </ul>
        <p>[*] = krävs ett giltigt bearer token i authorization headern.</p>
        <p>All information som skickas till och returneras från APIet är i JSON-format.</p>
    `)
})

// hämtar alla användare
app.get('/users', checkAuth, (req, res) => {
    db.query('SELECT id, username, first_name, last_name FROM users', (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Databasfel' })
        }
        res.json(results)
    })
})

// hämtar en användare med id
app.get('/users/:id', checkAuth, (req, res) => {
    const id = req.params.id
    db.query('SELECT id, username, first_name, last_name FROM users WHERE id = ?', [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Databasfel' })
        }

        // returnera 204 om användaren inte finns
        if (results.length === 0) {
            return res.status(204).send()
        }
        res.json(results[0])
    })
})

// att skapa en ny användare
app.post('/users', async (req, res) => {
    const { username, first_name, last_name, password } = req.body

    // det måste finnas ett username och password
    if (!username || !password){
        return res.status(400).json({ error: 'username och password är obligatoriskt' })
    }

    // "hashar"/krypterar lösenordet innan det sparas
    const hashedPassword = await bcrypt.hash(password, 10)

    db.query(
        'INSERT INTO users (username, first_name, last_name, password) VALUES (?, ?, ?, ?)',
        [username, first_name, last_name, hashedPassword],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Databasfel' })
            }
            // returnera den nya användaren med 201
            res.status(201).json({
                id: results.insertId,
                username,
                first_name,
                last_name
            })
        }
    )
})

// för att kunna uppdatera en användare
app.put('/users/:id', checkAuth, (req, res) => {
    const id = req.params.id
    const { username, first_name, last_name } = req.body

    db.query(
        'UPDATE users SET username = ?, first_name = ?, last_name = ? WHERE id = ?',
        [username, first_name, last_name, id],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Databasfel' })
            }
            // Om ingen användare hittades med det id
            if (results.affectedRows === 0) {
                return res.status(404).json({ error: 'Användaren hittades inte' })
            }
            res.json({ id: Number(id), username, first_name, last_name })
        }
    )
})

// logga in
app.post('/login', (req, res) => {
    const { username, password } = req.body

    // kollar så att username och password finns
    if (!username || !password) {
        return res.status(400).json({ error: 'username och password behövs' })
    }

    db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Databasfel' })
        }

        // om användaren inte finns
        if (results.length === 0) {
            return res.status(401).json({ error: 'Fel username eller password' })
        }

        const user = results[0]

        // jämför lösenordet med hashen i databasen
        const correct = await bcrypt.compare(password, user.password)

        if (!correct) {
            return res.status(401).json({ error: 'Fel username eller password' })
        }

            // skapar jwt som håller i en timme
            const token = jwt.sign({ id: user.id, username: user.username }, jwtSecret, { expiresIn: '1h' })

            res.json({ token })
    })
})

// startar servern
app.listen(3000, () => {
    console.log('Servern körs på http://localhost:3000')
})