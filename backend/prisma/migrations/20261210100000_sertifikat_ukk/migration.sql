CREATE TABLE "sertifikat_ukk" (
    "id" TEXT NOT NULL,
    "siswaId" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "sertifikat_ukk_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sertifikat_ukk_siswaId_key" ON "sertifikat_ukk"("siswaId");

ALTER TABLE "sertifikat_ukk" ADD CONSTRAINT "sertifikat_ukk_siswaId_fkey" FOREIGN KEY ("siswaId") REFERENCES "siswa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
