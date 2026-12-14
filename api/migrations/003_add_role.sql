-- Two roles: admin can delete gifts, user cannot. Existing accounts become user.
ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';
