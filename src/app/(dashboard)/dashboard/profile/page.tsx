import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import { ProfileForm } from "@/components/forms/profile-form";
import { ProfilePasswordResetCard } from "@/components/forms/profile-password-reset-card";
import { routes } from "@/lib/routes";
import { formatDate } from "@/lib/utils";
import { getAccountProfile } from "@/server/queries/profile";

/** Renders the profile page component. */
export default async function ProfilePage() {
  const profile = await getAccountProfile();
  if (!profile) redirect(routes.auth.login);

  return (
    <main className="w-full space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="text-sm text-muted-foreground">
          View and update the account details used across your workspace.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <CardDescription>Signed-in account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <OrganizationIdentity
                name={profile.name}
                email={profile.email}
                logoUrl={profile.logoUrl}
                previewable
              />
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Badge variant="secondary">
                  {profile.role === "ADMIN" ? "Platform admin" : "Organization"}
                </Badge>
                <Badge variant={profile.isActive ? "success" : "destructive"}>
                  {profile.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd className="font-medium">{profile.phone}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Member since</dt>
                  <dd className="font-medium">
                    {formatDate(profile.createdAt)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <ProfilePasswordResetCard email={profile.email} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Edit profile</CardTitle>
            <CardDescription>
              Update your name, contact details, organization description and
              logo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm profile={profile} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
