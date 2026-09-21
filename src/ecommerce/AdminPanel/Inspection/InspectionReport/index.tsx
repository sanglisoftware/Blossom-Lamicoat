import { createRef, useEffect, useRef, useState } from "react";
import axios from "axios";
import { FormInput } from "@/components/Base/Form";
import { TabulatorFull as Tabulator } from "tabulator-tables";
import "@/assets/css/vendors/tabulator.css";
import { BASE_URL } from "@/ecommerce/config/config";

type Row = { id: number; RollNo: string; FinalProduct: string; LaminationNo: number; Grade: string; Type: string; Mtr: number; Date: string };

function Main() {
  const token = localStorage.getItem("token");
  const tableRef = createRef<HTMLDivElement>();
  const table = useRef<Tabulator | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    axios.get(`${BASE_URL}/api/inspectionform?page=1&size=10000`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setRows((data.items ?? data.Items ?? []).map((item: any) => ({
        id: Number(item.id ?? item.Id), RollNo: String(item.rollNo ?? item.RollNo ?? ""),
        FinalProduct: String(item.finalProductName ?? item.FinalProductName ?? ""),
        LaminationNo: Number(item.laminationFormId ?? item.LaminationFormId ?? 0),
        Grade: String(item.gradeName ?? item.GradeName ?? ""), Type: String(item.rollType ?? item.RollType ?? ""),
        Mtr: Number(item.mtr ?? item.Mtr ?? 0), Date: String(item.createdDate ?? item.CreatedDate ?? "").slice(0, 10),
      })))).catch(() => setRows([]));
  }, [token]);

  useEffect(() => {
    if (!tableRef.current) return;
    table.current = new Tabulator(tableRef.current, { data: rows, layout: "fitColumns", responsiveLayout: "collapse", pagination: true, paginationSize: 10, placeholder: "No inspected rolls found", columns: [
      { title: "Sr.No", formatter: "rownum", width: 75, hozAlign: "center" }, { title: "Roll No", field: "RollNo" },
      { title: "Final Product", field: "FinalProduct" }, { title: "Lamination No", field: "LaminationNo" },
      { title: "Grade", field: "Grade" }, { title: "Type", field: "Type" }, { title: "MTR", field: "Mtr" }, { title: "Date", field: "Date" },
    ] });
    return () => { table.current?.destroy(); table.current = null; };
  }, [rows]);

  const filter = (value: string) => { setSearch(value); const term = value.trim().toLowerCase(); term ? table.current?.setFilter((row: Row) => Object.values(row).some(v => String(v).toLowerCase().includes(term))) : table.current?.clearFilter(true); };
  return <div className="mt-8"><h2 className="mb-4 text-lg font-medium">Inspection Roll Report</h2><div className="box p-5"><FormInput className="mb-3 w-72" placeholder="Search roll, product or grade..." value={search} onChange={e => filter(e.target.value)} /><div ref={tableRef} /></div></div>;
}

export default Main;
