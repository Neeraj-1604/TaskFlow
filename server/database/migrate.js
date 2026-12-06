#!/usr/bin/env node
/**
 * Migration runner.
 *
 * Applies every `database/migrations/*.sql` file once, in filename order, and
 * records it in the `schema_migrations` table. This exists because the Docker
 * entrypoint only runs the schema when the data volume is empty: a managed
 * database (Render, Railway, Fly.io, RDS) never sees that hook, and without a
 * record of what ran there is no safe way to change the schema later.
 *
 * Usage:
 *   npm run migrate                     # local, reads server/.env
 *   docker run --rm --env-file server/.env <image> node database/migrate.js
 *
 * Safe to run against a database that was created by the Compose entrypoint:
 * the migration files are idempotent, so the first run simply records them.
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const env = require('../src/config/env.js');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

const connect = async () => {
    const client = new Client({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.name,
    });
    await client.connect();
    return client;
};

const migrate = async () => {
    const client = await connect();

    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        const { rows } = await client.query('SELECT filename FROM schema_migrations');
        const applied = new Set(rows.map((row) => row.filename));

        const files = fs
            .readdirSync(MIGRATIONS_DIR)
            .filter((file) => file.endsWith('.sql'))
            .sort();

        let count = 0;

        for (const file of files) {
            if (applied.has(file)) {
                console.log(`skip  ${file} (already applied)`);
                continue;
            }

            const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');

            // One transaction per file: a failure leaves the previous state
            // intact and the file is not marked as applied.
            await client.query('BEGIN');
            try {
                await client.query(sql);
                await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
                await client.query('COMMIT');
            } catch (err) {
                await client.query('ROLLBACK');
                throw new Error(`Migration ${file} failed: ${err.message}`);
            }

            console.log(`apply ${file}`);
            count += 1;
        }

        console.log(count > 0 ? `Applied ${count} migration(s).` : 'Database is already up to date.');
    } finally {
        await client.end();
    }
};

migrate().catch((err) => {
    console.error(`Migration failed: ${err.message}`);
    process.exit(1);
});
