import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { isAppRole } from "@/lib/rbac";
import { OrganizationModel } from "@/models/organization";

/** Returns the account profile value or record to its caller. */
export async function getAccountProfile() {
  const session = await auth();
  const accountId = session?.user?.orgId;
  const role = session?.user?.role;
  if (!accountId || !isAppRole(role)) return null;

  await connectDB();
  const profile = await OrganizationModel.findOne({ _id: accountId, role })
    .select("name email phone description logoUrl isActive role createdAt")
    .lean();
  if (!profile) return null;

  return {
    id: profile._id.toString(),
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    description: profile.description ?? "",
    logoUrl: profile.logoUrl ?? null,
    role: profile.role,
    isActive: profile.isActive,
    createdAt: profile.createdAt.toISOString(),
  };
}
