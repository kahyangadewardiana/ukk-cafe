import LaporanTabs from "@/components/LaporanTabs";

export default function LaporanLayout({ children }: { children: React.ReactNode }) {
    return(
        <>
        <h1 className="mb-4 text-2xl font-bold">Laporan</h1>
        <LaporanTabs />
        {children}
        </>
    )
}