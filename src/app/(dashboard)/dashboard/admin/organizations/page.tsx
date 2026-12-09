import { redirect } from "next/navigation";
import { OrganizationStatusToggle } from "@/components/dashboard/organization-status-toggle";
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
import { getOrganizationsForAdmin } from "@/server/queries/admin";

export default async function OrganizationsPage() {
  const organizations = await getOrganizationsForAdmin();
  if (!organizations) redirect("/dashboard");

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
        <CommonTable
          rows={organizations}
          columns={columns}
          getRowKey={(organization) => organization.id}
          emptyMessage="No organization accounts yet."
        />
      </CardContent>
    </Card>
  );
}
