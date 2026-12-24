import { PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { requireSession } from "@/lib/auth-helpers";

export default async function AccountPage() {
  const { user } = await requireSession();

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-outfit text-3xl font-semibold text-white">My Account</h1>
        <p className="mt-1 text-sm text-brand-muted">Update your profile and keep your password safe.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="premium-card rounded-3xl p-6">
          <h2 className="font-outfit text-xl font-semibold text-white">Profile</h2>
          <ProfileForm name={user.name} email={user.email} />
        </div>
        <div id="password" className="premium-card scroll-mt-24 rounded-3xl p-6">
          <h2 className="font-outfit text-xl font-semibold text-white">Change Password</h2>
          <PasswordForm />
        </div>
      </div>
    </section>
  );
}
