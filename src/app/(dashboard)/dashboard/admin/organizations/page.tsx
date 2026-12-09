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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getOrganizationsForAdmin } from "@/server/queries/admin";

export default async function OrganizationsPage() {
  const organizations = await getOrganizationsForAdmin();
  if (!organizations) redirect("/dashboard");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization accounts</CardTitle>
        <CardDescription>
          Activate or deactivate organization access.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {organizations.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No organization accounts yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((organization) => (
                <TableRow key={organization.id}>
                  <TableCell>
                    <p className="font-medium">{organization.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {organization.email}
                    </p>
                  </TableCell>
                  <TableCell>{organization.phone}</TableCell>
                  <TableCell>
                    {new Date(organization.createdAt).toLocaleDateString(
                      "en-IN",
                    )}
                  </TableCell>
                  <TableCell>
                    <OrganizationStatusToggle
                      organizationId={organization.id}
                      organizationName={organization.name}
                      isActive={organization.isActive}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
