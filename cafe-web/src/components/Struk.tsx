export type DataStruk = {
    nomorPesanan: string,
    tanggal: string,
    meja: number,
    metode: string, // Metode Pembayaran
    items: {nama: string; jumlah: number; hargaSatuan: string; subtotalItem: string}[];
    subtotal: string,
    service: string,
    pajak: string,
    total: string,
}

function Baris({kiri, kanan, tebal = false} : {kiri: string; kanan: string; tebal?: boolean}) {
    return (
        <div className={"flex justify-between" + (tebal? "text-base font-bold" : "text-sm")}>
            <span className={tebal ? "" : "text-neutral-600"}>{kiri}</span>
            <span className={tebal ? "text-lg" : "font-medium"}>{kanan}</span>
        </div>
    )
}

export default function Struk({data} : {data: DataStruk}){
    return (
        <div className="mx-auto w-full max-w-sm rounded-xl border border-neutral-800 bg-white p-6">
            <p className="text-center text-lg font-bold">Kedai Kopi Senja</p>
            <p className="mb-4 text-center text-xs text-neutral-600">Struk Pesanan</p>

            <div className="space-y-1">
                <Baris kiri="No. Pesanan" kanan={data.nomorPesanan} />
                <Baris kiri="Tanggal" kanan={data.tanggal} />
                <Baris kiri="Meja" kanan={String(data.meja)} />
                <Baris kiri="Metode bayar" kanan={data.metode} />
            </div>

            <hr className="my-4 border-dashed border-neutral-800"/>

            <div className="space-y-3">
                {data.items.map((it, i) => (
                    <div key={i}>
                        <div className="flex justify-between text-sm font-semibold">
                            <span>{it.nama}</span>
                            <span>{it.subtotalItem}</span>
                        </div>
                        <p className="text-xs text-neutral-600">
                            {it.jumlah} * {it.hargaSatuan}
                        </p>
                    </div>
                ))}
            </div>

            <hr className="my-4 border-dashed border-neutral-800"/>

            <div className="space-y-1">
                <Baris kiri="Subtotal" kanan={data.subtotal}/>
                <Baris kiri="Service 5%" kanan={data.service}/>
                <Baris kiri="Pajak 10%" kanan={data.pajak}/>
            </div>
            <hr className="my-3 border-neutral-800"/>
            <Baris kiri="Total" kanan={data.total} tebal/>
        </div>
    )
}
