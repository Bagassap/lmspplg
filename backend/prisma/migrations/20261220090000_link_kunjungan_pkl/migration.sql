-- AlterTable
ALTER TABLE "pengaturan_sistem" ADD COLUMN     "tokenKunjunganPkl" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "pengaturan_sistem_tokenKunjunganPkl_key" ON "pengaturan_sistem"("tokenKunjunganPkl");

