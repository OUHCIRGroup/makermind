-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "librarianId" TEXT;

-- CreateTable
CREATE TABLE "Librarian" (
    "id" TEXT NOT NULL,
    "libraryName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Librarian_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Librarian_username_key" ON "Librarian"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Librarian_email_key" ON "Librarian"("email");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_librarianId_fkey" FOREIGN KEY ("librarianId") REFERENCES "Librarian"("id") ON DELETE SET NULL ON UPDATE CASCADE;
