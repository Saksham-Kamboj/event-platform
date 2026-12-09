import Link from "next/link";
import { redirect } from "next/navigation";
import { OrganizationStatusToggle } from "@/components/dashboard/organization-status-toggle";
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

export default async function OrganizationsPage() {
  const organizations = await getOrganizationsForAdmin();
  if (!organizations) redirect(routes.dashboard.home);

  type Organization = (typeof organizations)[number];
  const columns: CommonTableColumn<Organization>[] = [
    {
      id: "organization",
      header: "Organization",
      cell: (organization) => (
        <div>
          <p className="font-medium">{organization.name}</p>
          <p className="text-xs text-muted-foreground">{organization.email}</p>
        </div>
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
      cell: (organization) =>
        new Date(organization.createdAt).toLocaleDateString("en-IN"),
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
    {
      id: "actions",
      header: "Actions",
      cell: (organization) => (
        <OrganizationStatusToggle
          organizationId={organization.id}
          organizationName={organization.name}
          isActive={organization.isActive}
        />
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
            emptyMessage="No organization accounts yet."
          />
        ) : (
          <div className="rounded-lg bg-muted/60 px-6 py-10 text-center">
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
