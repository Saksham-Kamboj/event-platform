import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { OrganizationModel } from "@/models/organization";

export async function getOrganizationsForAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.orgId) return null;

  await connectDB();
  const organizations = await OrganizationModel.find({ role: "ORG" })
    .select("name email phone isActive createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return organizations.map((organization) => ({
    id: organization._id.toString(),
    name: organization.name,
    email: organization.email,
    phone: organization.phone,
    isActive: organization.isActive,
    createdAt: organization.createdAt.toISOString(),
  }));
}
