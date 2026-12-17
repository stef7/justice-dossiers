import 'dotenv/config';

// Tests never touch real data, so a fixed secret is fine here.
process.env['PAYLOAD_SECRET'] ??= 'test-only-secret';
