const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

(async () => {  
    const pool = new Pool({
        user: 'postgres',
        password: '1234',
        host: 'localhost',
        port: '5432',
        database: 'postgres'
    });

    try {
        const client = await pool.connect(); 
        console.log('Database connected successfully');
        
    } catch (error) {
        console.log('Database not connected', error);
    }
})();  
