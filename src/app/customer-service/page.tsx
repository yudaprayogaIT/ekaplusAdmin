import RequireAuth from "@/components/auth/RequireAuth";
import CustomerServicePage from "@/components/customer-service/CustomerServicePage";

export const metadata = { title: "Customer Service - EKA+ Admin", description: "Kelola laporan customer EkaPlus" };

export default function Page() {
  return <RequireAuth permission="feedback.read"><CustomerServicePage /></RequireAuth>;
}
