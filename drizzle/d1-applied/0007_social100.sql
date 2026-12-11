ALTER TABLE feedbacks ADD COLUMN kind TEXT NOT NULL DEFAULT 'wish';
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN title TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN announced_at INTEGER;
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN like_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN comment_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN image_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN submission_key TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX feedback_submission100 ON feedbacks(submission_key);
--> statement-breakpoint
UPDATE feedbacks SET like_count=(SELECT COUNT(*) FROM feedback_likes WHERE feedback_id=feedbacks.id),comment_count=(SELECT COUNT(*) FROM feedback_comments WHERE feedback_id=feedbacks.id);
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN reply_to INTEGER REFERENCES feedback_comments(id) ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN reply_name TEXT;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN is_anonymous INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN like_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN image_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE feedback_comments ADD COLUMN submission_key TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX comment_submission100 ON feedback_comments(submission_key);
--> statement-breakpoint
CREATE INDEX feedback_owner100 ON feedbacks(user_id,kind,id DESC);
--> statement-breakpoint
CREATE INDEX feedback_announcements100 ON feedbacks(kind,is_public,announced_at DESC);
--> statement-breakpoint
CREATE TABLE comment_likes100(comment_id INTEGER NOT NULL REFERENCES feedback_comments(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,PRIMARY KEY(comment_id,user_id));
--> statement-breakpoint
CREATE TABLE notification_state100(user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,unread INTEGER NOT NULL DEFAULT 0,announcement_before INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE notifications100(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,event_key TEXT NOT NULL UNIQUE,event_type TEXT NOT NULL,post_id INTEGER REFERENCES feedbacks(id) ON DELETE SET NULL,comment_id INTEGER REFERENCES feedback_comments(id) ON DELETE SET NULL,actor_name TEXT NOT NULL,actor_avatar TEXT NOT NULL,is_admin INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,read_at INTEGER);
--> statement-breakpoint
CREATE INDEX notification_owner100 ON notifications100(user_id,id DESC);
--> statement-breakpoint
CREATE INDEX notification_unread100 ON notifications100(user_id,read_at,id);
--> statement-breakpoint
CREATE TABLE announcement_reads100(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,announced_at INTEGER NOT NULL,PRIMARY KEY(user_id,post_id));
--> statement-breakpoint
CREATE TABLE social_image_usage100(id INTEGER PRIMARY KEY CHECK(id=1),bytes INTEGER NOT NULL DEFAULT 0,images INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
INSERT INTO social_image_usage100(id) VALUES(1);
--> statement-breakpoint
CREATE TABLE social_images100(id TEXT PRIMARY KEY NOT NULL,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,feedback_id INTEGER REFERENCES feedbacks(id) ON DELETE CASCADE,comment_id INTEGER REFERENCES feedback_comments(id) ON DELETE CASCADE,mime TEXT NOT NULL,thumb_mime TEXT NOT NULL,bytes INTEGER NOT NULL,width INTEGER NOT NULL,height INTEGER NOT NULL,ready INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,claim_token TEXT,claimed_at INTEGER);
--> statement-breakpoint
CREATE INDEX social_image_post100 ON social_images100(feedback_id,comment_id,created_at);
--> statement-breakpoint
CREATE INDEX social_image_owner100 ON social_images100(owner_id,created_at);
--> statement-breakpoint
CREATE INDEX social_image_claim100 ON social_images100(claim_token);
--> statement-breakpoint
CREATE TABLE social_image_cleanup100(id TEXT PRIMARY KEY NOT NULL,bytes INTEGER NOT NULL,created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TRIGGER wish_like_insert100 AFTER INSERT ON feedback_likes BEGIN UPDATE feedbacks SET like_count=like_count+1 WHERE id=NEW.feedback_id; END;
--> statement-breakpoint
CREATE TRIGGER wish_like_delete100 AFTER DELETE ON feedback_likes BEGIN UPDATE feedbacks SET like_count=MAX(0,like_count-1) WHERE id=OLD.feedback_id; END;
--> statement-breakpoint
CREATE TRIGGER wish_comment_insert100 AFTER INSERT ON feedback_comments BEGIN UPDATE feedbacks SET comment_count=comment_count+1 WHERE id=NEW.feedback_id; END;
--> statement-breakpoint
CREATE TRIGGER wish_comment_delete100 AFTER DELETE ON feedback_comments BEGIN UPDATE feedbacks SET comment_count=MAX(0,comment_count-1) WHERE id=OLD.feedback_id; END;
--> statement-breakpoint
CREATE TRIGGER comment_like_insert100 AFTER INSERT ON comment_likes100 BEGIN UPDATE feedback_comments SET like_count=like_count+1 WHERE id=NEW.comment_id; END;
--> statement-breakpoint
CREATE TRIGGER comment_like_delete100 AFTER DELETE ON comment_likes100 BEGIN UPDATE feedback_comments SET like_count=MAX(0,like_count-1) WHERE id=OLD.comment_id; END;
--> statement-breakpoint
CREATE TRIGGER notification_insert100 AFTER INSERT ON notifications100 WHEN NEW.read_at IS NULL BEGIN INSERT INTO notification_state100(user_id,unread) VALUES(NEW.user_id,1) ON CONFLICT(user_id) DO UPDATE SET unread=unread+1; END;
--> statement-breakpoint
CREATE TRIGGER notification_read100 AFTER UPDATE OF read_at ON notifications100 WHEN OLD.read_at IS NULL AND NEW.read_at IS NOT NULL BEGIN UPDATE notification_state100 SET unread=MAX(0,unread-1) WHERE user_id=NEW.user_id; END;
--> statement-breakpoint
CREATE TRIGGER notification_delete100 AFTER DELETE ON notifications100 WHEN OLD.read_at IS NULL BEGIN UPDATE notification_state100 SET unread=MAX(0,unread-1) WHERE user_id=OLD.user_id; END;
--> statement-breakpoint
CREATE TRIGGER social_image_reserve100 AFTER INSERT ON social_images100 BEGIN UPDATE social_image_usage100 SET bytes=bytes+NEW.bytes,images=images+1 WHERE id=1; END;
--> statement-breakpoint
CREATE TRIGGER social_image_attach100 AFTER UPDATE OF feedback_id,comment_id ON social_images100 WHEN OLD.feedback_id IS NULL AND NEW.feedback_id IS NOT NULL BEGIN UPDATE feedbacks SET image_count=image_count+1 WHERE id=NEW.feedback_id AND NEW.comment_id IS NULL;UPDATE feedback_comments SET image_count=image_count+1 WHERE id=NEW.comment_id; END;
--> statement-breakpoint
CREATE TRIGGER social_image_delete100 AFTER DELETE ON social_images100 BEGIN INSERT OR IGNORE INTO social_image_cleanup100(id,bytes,created_at) VALUES(OLD.id,OLD.bytes,CAST(strftime('%s','now') AS INTEGER)*1000);UPDATE social_image_usage100 SET images=MAX(0,images-1) WHERE id=1;UPDATE feedbacks SET image_count=MAX(0,image_count-1) WHERE id=OLD.feedback_id AND OLD.comment_id IS NULL;UPDATE feedback_comments SET image_count=MAX(0,image_count-1) WHERE id=OLD.comment_id; END;
