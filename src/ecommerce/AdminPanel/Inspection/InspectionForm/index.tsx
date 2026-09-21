import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Button from "@/components/Base/Button";
import { FormInput, FormLabel } from "@/components/Base/Form";
import TomSelect from "@/components/Base/TomSelect";
import { BASE_URL } from "@/ecommerce/config/config";

type LaminationOption = { id: number; finalProductName: string; finalProductQtyMtr: number; inspectedMtr: number; balanceMtr: number };
type Grade = { id?: number; Id?: number; name?: string; Name?: string };
type GradeName = "First Grade" | "Second Grade" | "Bit" | "Cut Piece";
type RollRow = { key: number; gradeName: GradeName; mtr: string };
const gradeNames: GradeName[] = ["First Grade", "Second Grade", "Bit", "Cut Piece"];
const createInitialRows = (): RollRow[] => gradeNames.map((gradeName, index) => ({ key: Date.now() + index, gradeName, mtr: "" }));

const Main = () => {
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };
  const [laminations, setLaminations] = useState<LaminationOption[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [laminationId, setLaminationId] = useState("");
  const [rolls, setRolls] = useState<RollRow[]>(createInitialRows);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    const [laminationResponse, gradeResponse] = await Promise.all([
      axios.get(`${BASE_URL}/api/inspectionform/available-lamination`, { headers }),
      axios.get(`${BASE_URL}/api/grade?page=1&size=1000`, { headers }),
    ]);
    setLaminations(laminationResponse.data ?? []);
    setGrades(gradeResponse.data?.items ?? gradeResponse.data?.Items ?? []);
  };

  useEffect(() => { void loadData().catch(() => setError("Failed to load inspection data.")); }, [token]);
  const selected = laminations.find((item) => item.id === Number(laminationId));
  const enteredMtr = useMemo(() => rolls.reduce((sum, row) => sum + Number(row.mtr || 0), 0), [rolls]);

  const updateRoll = (key: number, field: keyof RollRow, value: string) =>
    setRolls((current) => current.map((row) => row.key === key ? { ...row, [field]: value } : row));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (!laminationId) return setError("Select a lamination final product.");
    const enteredRolls = rolls.filter((row) => Number(row.mtr) > 0);
    if (enteredRolls.length === 0) return setError("Enter MTR for at least one grade roll.");
    const gradeByName = new Map(grades.map((grade) => [String(grade.name ?? grade.Name).trim().toLowerCase(), Number(grade.id ?? grade.Id)]));
    if (enteredRolls.some((row) => !gradeByName.get(row.gradeName.toLowerCase()))) return setError("The four inspection grades are not configured. Restart the backend once and try again.");
    if (selected && enteredMtr > selected.balanceMtr) return setError(`Only ${selected.balanceMtr} MTR is available.`);
    try {
      for (const roll of enteredRolls) {
        await axios.post(`${BASE_URL}/api/inspectionform`, {
          laminationFormId: Number(laminationId), gradeId: gradeByName.get(roll.gradeName.toLowerCase()),
          rollType: roll.gradeName === "Bit" ? "Bit" : roll.gradeName === "Cut Piece" ? "Cut Piece" : "Roll",
          mtr: Number(roll.mtr), wastageMtr: 0,
        }, { headers });
      }
      setSuccess(`${enteredRolls.length} inspected roll(s) created successfully.`);
      setLaminationId("");
      setRolls(createInitialRows());
      await loadData();
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail ?? "Failed to save inspection rolls.");
    }
  };

  return <div className="p-6">
    <h2 className="mb-6 text-xl font-medium">Finished Product Inspection & Roll Making</h2>
    <form className="box w-full p-5" onSubmit={submit}>
      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <FormLabel>Lamination Final Product</FormLabel>
          <TomSelect key={`lam-${laminations.map(x => x.id).join("-")}`} value={laminationId} onChange={(event) => setLaminationId(event.target.value)} options={{ placeholder: "Search final product", allowEmptyOption: true }}>
            <option value="">Select Lamination Final Product</option>
            {laminations.map((item) => <option key={item.id} value={item.id}>{item.finalProductName} - Lamination #{item.id} ({item.balanceMtr} MTR available)</option>)}
          </TomSelect>
        </div>
        <div><FormLabel>Available MTR</FormLabel><FormInput readOnly value={selected?.balanceMtr ?? ""} /></div>
      </div>

      <div className="w-full rounded border">
        <table className="w-full text-sm"><thead className="bg-slate-100 dark:bg-darkmode-800"><tr>
          <th className="w-16 px-3 py-3 text-left">#</th><th className="w-1/3 px-3 py-3 text-left">Grade</th><th className="px-3 py-3 text-left">Roll MTR</th><th className="w-64 px-3 py-3">Action</th>
        </tr></thead><tbody>{rolls.map((row, index) => <tr key={row.key} className="border-t">
          <td className="px-3 py-2">{index + 1}</td>
          <td className="px-3 py-2 font-medium">{row.gradeName}</td>
          <td className="px-3 py-2"><FormInput type="number" min="0.01" step="0.01" placeholder="50" value={row.mtr} onChange={(event) => updateRoll(row.key, "mtr", event.target.value)} /></td>
          <td className="px-3 py-2 text-center"><Button type="button" variant="outline-primary" className="mr-2" onClick={() => setRolls(current => [...current, { key: Date.now(), gradeName: row.gradeName, mtr: "" }])}>Add Same Grade</Button>{rolls.filter(x => x.gradeName === row.gradeName).length > 1 && <Button type="button" variant="danger" onClick={() => setRolls(current => current.filter(x => x.key !== row.key))}>Remove</Button>}</td>
        </tr>)}</tbody></table>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="font-medium">Total: {enteredMtr} MTR</span>
        {selected && <span className={enteredMtr > selected.balanceMtr ? "text-danger" : "text-slate-500"}>Remaining after save: {selected.balanceMtr - enteredMtr} MTR</span>}
        <Button type="submit" variant="primary" className="ml-auto w-28">Submit</Button>
      </div>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {success && <p className="mt-3 text-sm text-success">{success}</p>}
    </form>
  </div>;
};

export default Main;
