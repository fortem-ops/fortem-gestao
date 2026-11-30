import { AuthProvider } from "@/contexts/AuthContext";
import { OAuthPortalReturn } from "@/components/portal/OAuthPortalReturn";

export default function RetornoOAuthPublico() {
  return (
    <AuthProvider>
      <OAuthPortalReturn />
    </AuthProvider>
  );
}
