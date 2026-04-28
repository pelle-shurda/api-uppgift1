const express = require ('express')
const mysql = require ('mysql2')
const app = express()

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
            <li><b>GET /users</b> - returnerar alla användare.</li>
            <li><b>GET /users/:id</b> - returnerar en user med angivet id eller status 204 om användaren saknas.</li>
            <li><b>POST /users</b> - skapar en ny användare. Accepterar JSON på formatet {"username": "unikt namn", "first_name": "", "last_name": ""}. username är obligatoriskt och ska vara unikt.</li>
    `)
})

// hämtar alla användare
app.get('/users', (req, res) => {
    db.query('SELECT * FROM users', (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Databasfel' })
        }
        res.json(results)
    })
})

// hämtar en användare med id
app.get('/users/:id', (req, res) => {
    const id = req.params.id
    db.query('SELECT * FROM users WHERE id = ?', [id], (err, results) => {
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
app.post('/users', (req, res) => {
    const { username, first_name, last_name } = req.body

    // det måste finnas ett username
    if (!username) {
        return res.status(400).json({ error: 'username är obligatoriskt' })
    }

    db.query(
        'INSERT INTO users (username, first_name, last_name) VALUES (?, ?, ?)',
        [username, first_name, last_name],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Databasfel' })
            }
            // returnera det som skapats med 201
            res.status(201).json({
                id: results.insertId,
                username,
                first_name,
                last_name
            })
        }
    )
})

// startar servern
app.listen(3000, () => {
    console.log('Servern körs på http://localhost:3000')
})