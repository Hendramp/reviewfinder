import ResetPasswordForm from "@/app/reset-password/ResetPasswordForm";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?reset=invalid");

  return <div className="page-shell grid min-h-[78vh] items-center py-10">
    <section className="login-panel mx-auto w-full max-w-md">
      <p className="eyebrow">Account recovery</p>
      <h1 className="serif mt-2 text-3xl">Choose a new password.</h1>
      <ResetPasswordForm />
    </section>
  </div>;
}
