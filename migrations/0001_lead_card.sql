-- The post's extras for its card (docs/adr/0002). A deploy runs each file here once.
ALTER TABLE leads ADD COLUMN card TEXT;
