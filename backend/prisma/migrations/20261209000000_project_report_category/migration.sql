-- Register a selectable category for existing editors. No articles are published here.
INSERT INTO "NewsCategory" ("slug", "nameZh", "nameEn", "sortOrder", "updatedAt")
VALUES ('project-report', '项目报道', 'Project Reports', 30, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
