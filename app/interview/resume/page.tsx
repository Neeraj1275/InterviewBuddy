import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getResume } from "@/lib/store";
import { ResumeUploader } from "@/components/resume-uploader";

export default async function ResumePage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  const resume = await getResume(user.id);
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6 sm:p-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">My resume</h1>
        <p className="mt-1 text-muted-foreground">Upload it once, then tick “Personalize with my resume” when you start an interview.</p>
      </header>
      <ResumeUploader resume={resume} />
    </div>
  );
}
