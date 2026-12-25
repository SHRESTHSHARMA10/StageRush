-- Unlisting preserves the original names, prices and relationships on issued tickets.
ALTER TABLE concerts ADD COLUMN listed boolean NOT NULL DEFAULT true;
ALTER TABLE concerts ADD COLUMN demo boolean NOT NULL DEFAULT false;
