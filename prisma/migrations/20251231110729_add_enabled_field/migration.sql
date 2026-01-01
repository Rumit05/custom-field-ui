-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TextFieldBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_TextFieldBlock" ("createdAt", "errorMessage", "id", "label", "required", "shop", "title") SELECT "createdAt", "errorMessage", "id", "label", "required", "shop", "title" FROM "TextFieldBlock";
DROP TABLE "TextFieldBlock";
ALTER TABLE "new_TextFieldBlock" RENAME TO "TextFieldBlock";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
