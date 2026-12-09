import Link from "next/link";
import { redirect } from "next/navigation";
import { OrganizationStatusMenuItem } from "@/components/dashboard/organization-status-menu-item";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CommonTable,
  type CommonTableColumn,
} from "@/components/shared/common-table";
import { Button } from "@/components/ui/button";
import { getOrganizationsForAdmin } from "@/server/queries/admin";
import { routes } from "@/lib/routes";
import { formatDate } from "@/lib/utils";

export default async function OrganizationsPage() {
  const organizations = await getOrganizationsForAdmin();
  if (!organizations) redirect(routes.dashboard.home);

  type Organization = (typeof organizations)[number];
  const columns: CommonTableColumn<Organization>[] = [
    {
      id: "organization",
      header: "Organization",
      cell: (organization) => (
        <OrganizationIdentity
          name={organization.name}
          email={organization.email}
          logoUrl={organization.logoUrl}
        />
      ),
    },
    {
      id: "phone",
      header: "Phone",
      cell: (organization) => organization.phone,
    },
    {
      id: "created",
      header: "Created",
      cell: (organization) => formatDate(organization.createdAt),
    },
    {
      id: "access",
      header: "Access",
      cell: (organization) => (
        <Badge variant={organization.isActive ? "success" : "secondary"}>
          {organization.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization accounts</CardTitle>
        <CardDescription>
          Activate or deactivate organization access.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {organizations.length > 0 ? (
          <CommonTable
            rows={organizations}
            columns={columns}
            getRowKey={(organization) => organization.id}
            rowActions={(organization) => (
              <OrganizationStatusMenuItem
                organizationId={organization.id}
                isActive={organization.isActive}
              />
            )}
            emptyMessage="No organization accounts yet."
          />
        ) : (
          <div className="rounded-md bg-muted/60 px-4 py-6 text-center">
            <p className="font-medium">No organization accounts yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Organization accounts will appear here after signup.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href={routes.auth.register}>Open organization signup</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
