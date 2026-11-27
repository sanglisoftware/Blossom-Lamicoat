import { createRef, useEffect, useRef, useState } from "react";
import axios from "axios";
import { FormInput } from "@/components/Base/Form";
import { TabulatorFull as Tabulator } from "tabulator-tables";
import "@/assets/css/vendors/tabulator.css";
import { BASE_URL } from "@/ecommerce/config/config";
import { useNavigate } from "react-router-dom";

type LaminationApiItem = {
  id?: number;
  Id?: number;
  workerName?: string;
  WorkerName?: string;
  finalProductName?: string;
  FinalProductName?: string;
  finalProductQtyMtr?: number;
  FinalProductQtyMtr?: number;
  clothRollCode?: string;
  ClothRollCode?: string;
  pvcBatchNo?: string;
  PVCBatchNo?: string;
  pvcQty?: number;
  PVCQty?: number;
  mixtureName?: string;
  MixtureName?: string;
  mixtureQty?: number;
  MixtureQty?: number;
  chemicalName?: string;
  ChemicalName?: string;
  chemicalQty?: number;
  ChemicalQty?: number;
  bounding?: string;
  Bounding?: string;
  temperature?: number;
  Temperature?: number;
  processTime?: string;
  ProcessTime?: string;
};

type LaminationPagedResponse = {
  items?: LaminationApiItem[];
  Items?: LaminationApiItem[];
};

type LaminationRow = {
  id: number;
  Worker: string;
  FinalProduct: string;
  FinalProductQtyMtr: number;
  FabricRollNo: string;
  PVCRollNo: string;
  PVCQty: number;
  Mixture: string;
  MixtureQty: number;
  ChemicalNo: string;
  ChemicalQty: number;
  Bounding: string;
  Temp: number;
  Time: string;
};

function Main() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const tableRef = createRef<HTMLDivElement>();
  const tabulator = useRef<Tabulator | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [tableData, setTableData] = useState<LaminationRow[]>([]);

  useEffect(() => {
    const fetchLaminationReport = async () => {
      try {
        const response = await axios.get<LaminationPagedResponse>(
          `${BASE_URL}/api/laminationform?page=1&size=1000`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const items = response.data?.items ?? response.data?.Items ?? [];
        const mappedRows: LaminationRow[] = items.map((item, index) => ({
          id: Number(item.id ?? item.Id ?? index + 1),
          Worker: String(item.workerName ?? item.WorkerName ?? ""),
          FinalProduct: String(item.finalProductName ?? item.FinalProductName ?? ""),
          FinalProductQtyMtr: Number(item.finalProductQtyMtr ?? item.FinalProductQtyMtr ?? 0),
          FabricRollNo: String(item.clothRollCode ?? item.ClothRollCode ?? ""),
          PVCRollNo: String(item.pvcBatchNo ?? item.PVCBatchNo ?? ""),
          PVCQty: Number(item.pvcQty ?? item.PVCQty ?? 0),
          Mixture: String(item.mixtureName ?? item.MixtureName ?? ""),
          MixtureQty: Number(item.mixtureQty ?? item.MixtureQty ?? 0),
          ChemicalNo: String(item.chemicalName ?? item.ChemicalName ?? ""),
          ChemicalQty: Number(item.chemicalQty ?? item.ChemicalQty ?? 0),
          Bounding: String(item.bounding ?? item.Bounding ?? ""),
          Temp: Number(item.temperature ?? item.Temperature ?? 0),
          Time: String(item.processTime ?? item.ProcessTime ?? ""),
        }));

        setTableData(mappedRows);
      } catch (error) {
        console.error("Error fetching lamination report:", error);
        setTableData([]);
      }
    };

    fetchLaminationReport();
  }, [token]);

  useEffect(() => {
    if (!tableRef.current) return;

    tabulator.current = new Tabulator(tableRef.current, {
      data: tableData,
      layout: "fitDataStretch",
      responsiveLayout: false,
      placeholder: "No matching records found",
      pagination: true,
      paginationSize: 10,
      paginationSizeSelector: [10, 20, 30, 40],
      columns: [
        { title: "Sr.No", formatter: "rownum", width: 80, hozAlign: "center" },
        { title: "Worker", field: "Worker", minWidth: 150 },
        { title: "Final Product", field: "FinalProduct", minWidth: 180 },
        { title: "Final Product MTR", field: "FinalProductQtyMtr", minWidth: 130 },
        { title: "Fabric Roll No", field: "FabricRollNo", minWidth: 170 },
        { title: "PVC Roll No", field: "PVCRollNo", minWidth: 150 },
        { title: "PVC Qty", field: "PVCQty", minWidth: 100 },
        { title: "Chemical Mixture", field: "Mixture", minWidth: 180 },
        { title: "Mixture Qty", field: "MixtureQty", minWidth: 110 },
        { title: "Bonding Chemical", field: "ChemicalNo", minWidth: 180 },
        { title: "Bonding Qty", field: "ChemicalQty", minWidth: 110 },
        { title: "Bonding Used", field: "Bounding", minWidth: 120 },
        { title: "Temp", field: "Temp", minWidth: 90 },
        { title: "Time", field: "Time", minWidth: 130 },
        {
          title: "Action",
          width: 100,
          hozAlign: "center",
          formatter: () => "<button class='rounded bg-primary px-3 py-1 text-white'>Edit</button>",
          cellClick: (_event, cell) => navigate(`/lamination-form?edit=${cell.getRow().getData().id}`),
        },
      ],
    });

    return () => {
      tabulator.current?.destroy();
      tabulator.current = null;
    };
  }, [tableData]);

  const handleSearch = (value: string) => {
    const term = value.trim().toLowerCase();
    setSearchTerm(value);

    if (!term) {
      tabulator.current?.clearFilter(true);
      return;
    }

    tabulator.current?.setFilter((row: LaminationRow) =>
      [
        row.Worker,
        row.FinalProduct,
        row.FinalProductQtyMtr,
        row.FabricRollNo,
        row.PVCRollNo,
        row.PVCQty,
        row.Mixture,
        row.MixtureQty,
        row.ChemicalNo,
        row.ChemicalQty,
        row.Bounding,
        row.Temp,
        row.Time,
      ].some((fieldValue) => String(fieldValue).toLowerCase().includes(term))
    );
  };

  return (
    <>
      <div className="flex items-center justify-between mt-8 mb-4">
        <h2 className="text-lg font-medium">Lamination Report</h2>
      </div>

      <div className="p-5 box">
        <div className="flex items-center mb-3">
          <span className="mr-2 font-medium">Search:</span>
          <FormInput
            type="text"
            placeholder="Search all fields..."
            className="w-64"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        <div ref={tableRef}></div>
      </div>
    </>
  );
}

export default Main;
