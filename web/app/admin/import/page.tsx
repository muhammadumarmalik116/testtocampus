import { getTests } from "@/lib/data";
import ImportForm from "./ImportForm";

export default async function AdminImport() {
  const tests = await getTests();
  return <><h2>Add many questions at once</h2><ImportForm testIds={tests.map((t) => t.id)} /></>;
}
