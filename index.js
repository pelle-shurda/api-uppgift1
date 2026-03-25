const express = require ('express')
const mysql = require ('mysql2')
const app = express()

app.use(express.json())

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'api-uppgift'
})

db.connect((err) => {
    if (err) {
        console.error('Kunde inte ansluta till databasen.', err)
        return

    }
    console.log('Ansluten till databasen!')
})

app.get('/', (req, res) => {
    res.json('Välkommen till min API!')
})

app.listen(3000, () => {
    console.log('Servern körs på http://localhost:3000')
})

