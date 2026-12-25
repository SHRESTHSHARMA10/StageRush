ALTER TABLE concerts ADD COLUMN genre text NOT NULL DEFAULT 'Live music',
    ADD COLUMN description text NOT NULL DEFAULT '';
