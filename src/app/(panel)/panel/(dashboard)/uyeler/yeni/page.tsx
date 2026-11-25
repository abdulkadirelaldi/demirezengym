import { MemberCreateForm } from "@/components/panel/member-forms";
import { ButtonLink, Card, PageHeader } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { todayKey } from "@/lib/time";
import { getPlanOptions, getTrainerOptions } from "@/server/queries/panel";

export const metadata = { title: "Yeni üye" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function NewMemberPage() {
  await requireAdmin();
  const [trainers, plans] = await Promise.all([getTrainerOptions(), getPlanOptions()]);
  return (
    <>
      <PageHeader
        title="Yeni üye"
        description="Üye oluşturulunca tek kullanımlık davet linki üretilir; üye bu linkle şifresini belirleyip portala girer."
        actions={<ButtonLink href="/panel/uyeler" secondary>← Üyeler</ButtonLink>}
      />
      <Card>
        <MemberCreateForm trainers={trainers} plans={plans} today={todayKey()} />
      </Card>
    </>
  );
}
