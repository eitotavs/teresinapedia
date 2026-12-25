export type StatusNivel = "real" | "parcial" | "demo";

export interface DatasetStatusEntry {
  id: string;
  title: string;
  source: string;
  status: StatusNivel;
  records: number | null;
  period: string[] | null;
  notes: string;
  limitations: string;
  pipelinePath: string;
  pipelineUrl: string;
  updatedAt: string | null;
}

export interface EspecialStatusEntry {
  codigo: "01" | "02" | "03" | "04" | "07";
  titulo: string;
  rota: string;
  manifestUrl: string;
  updatedAt: string | null;
  cadencia: string;
  datasets: DatasetStatusEntry[];
}

export interface RedeStatus {
  geradoEm: string;
  resumo: {
    especiaisNoAr: number;
    totalDatasets: number;
    datasetsReais: number;
    datasetsParciais: number;
    datasetsDemo: number;
    totalRegistros: number;
  };
  especiais: EspecialStatusEntry[];
}
