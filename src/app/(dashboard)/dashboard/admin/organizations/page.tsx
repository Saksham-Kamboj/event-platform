import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TableCardSkeleton } from "@/components/dashboard/section-loading";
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

type OrganizationsPageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

type Organization = NonNullable<
  Awaited<ReturnType<typeof getOrganizationsForAdmin>>
>["organizations"][number];

const columns: CommonTableColumn<Organization>[] = [
  {
    id: "organization",
    header: "Organization",
    /** Renders the cell content for its table row. */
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
    /** Renders the cell content for its table row. */
    cell: (organization) => organization.phone,
  },
  {
    id: "created",
    header: "Created",
    /** Renders the cell content for its table row. */
    cell: (organization) => formatDate(organization.createdAt),
  },
  {
    id: "access",
    header: "Access",
    /** Renders the cell content for its table row. */
    cell: (organization) => (
      <Badge variant={organization.isActive ? "success" : "secondary"}>
        {organization.isActive ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

/** Renders the available organization access action for a table row. */
function renderOrganizationActions(organization: Organization) {
  return (
    <OrganizationStatusMenuItem
      organizationId={organization.id}
      isActive={organization.isActive}
    />
  );
}

/** Loads and renders the organizations table inside a Suspense boundary. */
async function OrganizationsContent({
  searchParams,
}: Readonly<OrganizationsPageProps>) {
  const data = await getOrganizationsForAdmin(await searchParams);
  if (!data) redirect(routes.dashboard.admin.organizations);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization accounts</CardTitle>
        <CardDescription>
          Activate or deactivate organization access.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.organizations.length > 0 ? (
          <CommonTable
            rows={data.organizations}
            columns={columns}
            getRowKey={(organization) => organization.id}
            rowActions={renderOrganizationActions}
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {data.total.toLocaleString("en-IN")} organizations · Page{" "}
            {data.page} of {data.pageCount}
          </p>
          <div className="flex gap-2">
            {data.page > 1 ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  href={routes.dashboard.admin.organizationsPage(data.page - 1)}
                >
                  Previous
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Previous
              </Button>
            )}
            {data.page < data.pageCount ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  href={routes.dashboard.admin.organizationsPage(data.page + 1)}
                >
                  Next
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Next
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Renders the organizations page component. */
export default function OrganizationsPage({
  searchParams,
}: Readonly<OrganizationsPageProps>) {
  return (
    <Suspense fallback={<TableCardSkeleton rows={6} hasFilters={false} />}>
      <OrganizationsContent searchParams={searchParams} />
    </Suspense>
  );
}
