<?php
declare(strict_types=1);

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $dsn = (string) cfg('db.dsn');
    if (str_starts_with($dsn, 'sqlite:')) {
        $file = substr($dsn, 7);
        $fresh = !is_file($file);
        if ($fresh && !is_dir(dirname($file))) mkdir(dirname($file), 0775, true);
    }
    $pdo = new PDO($dsn, cfg('db.user'), cfg('db.pass'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    if (str_starts_with($dsn, 'sqlite:')) {
        $pdo->exec('PRAGMA foreign_keys = ON');
        // Local development creates (and later extends) its tables on first use
        if ((int) $pdo->query('PRAGMA user_version')->fetchColumn() < SCHEMA_VERSION) {
            $pdo->exec((string) file_get_contents(AKT_ROOT . '/schema/sqlite.sql'));
            $pdo->exec('PRAGMA user_version = ' . SCHEMA_VERSION);
        }
    }
    return $pdo;
}

// 1: donor accounts. 2: CMS (staff, content, pages, media, revisions, audit log). 3: blog posts and categories.
// 4: card payment attempts.
const SCHEMA_VERSION = 4;

function is_mysql(): bool
{
    return str_starts_with((string) cfg('db.dsn'), 'mysql:');
}

/**
 * MySQL: create any missing tables from schema/mysql.sql (every statement is CREATE ... IF NOT EXISTS),
 * so a site that imported the donor-accounts schema picks up the CMS tables without a manual step.
 */
function ensure_schema(): void
{
    static $done = false;
    if ($done) return;
    ensure_tables();
    migrate_payments();
    $done = true;
}

/** Columns added to payments after the first release (what the bank reported); safe to run on every request. */
function migrate_payments(): void
{
    try {
        db()->query('SELECT bank_status, card_mask, bank_message FROM payments LIMIT 1');
    } catch (PDOException $e) {
        foreach (['bank_status SMALLINT NULL', 'card_mask VARCHAR(24) NULL', 'bank_message VARCHAR(190) NULL'] as $col) {
            try { db()->exec('ALTER TABLE payments ADD COLUMN ' . $col); } catch (PDOException $e2) { /* already there */ }
        }
    }
}

function ensure_tables(): void
{
    if (!is_mysql()) { db(); return; }
    try {
        db()->query('SELECT 1 FROM staff LIMIT 1');
        db()->query('SELECT 1 FROM content LIMIT 1');
        db()->query('SELECT 1 FROM posts LIMIT 1');
        db()->query('SELECT 1 FROM payments LIMIT 1');
        return;
    } catch (PDOException $e) {
        // fall through and create what is missing
    }
    $sql = (string) file_get_contents(AKT_ROOT . '/schema/mysql.sql');
    foreach (preg_split('/;\s*\n/', $sql) as $stmt) {
        $stmt = trim(preg_replace('/^--.*$/m', '', $stmt) ?? '');
        if ($stmt !== '') db()->exec($stmt);
    }
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

function one(string $sql, array $params = []): ?array
{
    $row = q($sql, $params)->fetch();
    return $row === false ? null : $row;
}

function all(string $sql, array $params = []): array
{
    return q($sql, $params)->fetchAll();
}

function insert(string $table, array $row): int
{
    $cols = array_keys($row);
    $sql = sprintf(
        'INSERT INTO %s (%s) VALUES (%s)',
        $table,
        implode(', ', $cols),
        implode(', ', array_fill(0, count($cols), '?'))
    );
    q($sql, array_values($row));
    return (int) db()->lastInsertId();
}
