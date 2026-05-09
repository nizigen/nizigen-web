-- Enable RLS for owner-scoped tables
ALTER TABLE content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE discover_import_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE mine_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE circle_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE circle_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE circle_share_projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE album_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE album_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE album_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbox_events ENABLE ROW LEVEL SECURITY;

-- Owner policy pattern
CREATE POLICY owner_content_items ON content_items
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_progress_records ON progress_records
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_item_ratings ON item_ratings
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_item_moments ON item_moments
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_discover_import_records ON discover_import_records
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_calendar_events ON calendar_events
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_mine_profiles ON mine_profiles
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_settings_profiles ON settings_profiles
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_circle_posts ON circle_posts
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_circle_media ON circle_media
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_circle_share_projections ON circle_share_projections
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_album_assets ON album_assets
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_album_folders ON album_folders
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_album_references ON album_references
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY owner_outbox_events ON outbox_events
USING (owner_user_id = current_setting('app.user_id', true)::uuid)
WITH CHECK (owner_user_id = current_setting('app.user_id', true)::uuid);
