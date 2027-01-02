import { useRouter } from "expo-router";
import { useState } from "react";
import type { Incident } from "@/features/local/rules";
import { useLocalData } from "@/features/local/store";
import { useText } from "@/i18n";
import { Choices, Message, Row } from "@/ui/kit";
import { ListPage, localQuery } from "@/ui/list";

export default function IncidentsScreen() {
  const { t, format } = useText();
  const router = useRouter();
  const [status, setStatus] = useState<Incident["status"]>("OPEN");
  const incidents = useLocalData((state) => state.incidents);
  return (
    <ListPage
      query={localQuery(incidents.filter((incident) => incident.status === status))}
      empty={t("incident.empty")}
      header={
        <>
          <Message text={t("local.hint")} />
          <Choices<Incident["status"]> value={status} onChange={setStatus} options={(["OPEN", "RESOLVED"] as const).map((value) => ({ value, label: t(`incident.status.${value}`) }))} />
        </>
      }
      add={{ label: t("incident.new"), onPress: () => router.push("/anomalie") }}
      render={(incident) => (
        <Row title={incident.title} detail={[t(`incident.type.${incident.type}`), t(`priority.${incident.severity}`), format.date(incident.createdAt)].join(", ")} onPress={() => router.push({ pathname: "/anomalie", params: { id: incident.id } })} />
      )}
    />
  );
}
