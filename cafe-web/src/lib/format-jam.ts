// Meyusun format tanggal dan jam untuk struk
export function formatTanggalJam(waktu: Date): string {
    const tanggal = waktu.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
    });

    const jam = waktu.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
    })
    
    return `${tanggal} ${jam.replace(".", ":")}`;
}