-- CreateTable
CREATE TABLE "MeetupFeedback" (
    "hangoutId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "met" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeetupFeedback_pkey" PRIMARY KEY ("hangoutId","userId")
);

-- AddForeignKey
ALTER TABLE "MeetupFeedback" ADD CONSTRAINT "MeetupFeedback_hangoutId_fkey" FOREIGN KEY ("hangoutId") REFERENCES "Hangout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetupFeedback" ADD CONSTRAINT "MeetupFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
