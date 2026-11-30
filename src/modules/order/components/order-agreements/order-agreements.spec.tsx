import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import OrderAgreements from "./index"
import type { Agreement } from "@lib/util/agreements"

const kept: Agreement[] = [
  {
    kind: "distance_sales",
    title: "Mesafeli Satış Sözleşmesi",
    version: "2026-11-30",
    content_hash: "b",
    body: "<h2>Mesafeli Satış Sözleşmesi</h2><p>600,00 TL</p>",
    accepted_at: "2026-11-30T11:05:00Z",
  },
  {
    kind: "pre_information",
    title: "Ön Bilgilendirme Formu",
    version: "2026-11-30",
    content_hash: "a",
    body: "<h2>Ön Bilgilendirme Formu</h2><p>Cayma hakkı</p>",
    accepted_at: "2026-11-30T11:05:00Z",
  },
]

describe("siparişin sözleşmeleri", () => {
  it("liste boşsa hiçbir şey göstermez", () => {
    const { container } = render(<OrderAgreements agreements={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("belgeleri onay zamanıyla (Türkiye saati) listeler, okunur ve yazdırılır", () => {
    render(<OrderAgreements agreements={kept} />)
    const items = screen.getAllByRole("listitem")
    expect(items[0]).toHaveTextContent("Ön Bilgilendirme Formu")
    expect(items[0]).toHaveTextContent("Onaylandı: 30.11.2026 14:05")
    expect(screen.queryByText("Cayma hakkı")).toBeNull()

    fireEvent.click(screen.getAllByRole("button", { name: "Oku" })[0])
    expect(screen.getByText("Cayma hakkı")).toBeInTheDocument()

    const doc = { write: vi.fn(), close: vi.fn() }
    const print = vi.fn()
    const open = vi.spyOn(window, "open").mockReturnValue({ document: doc, focus: vi.fn(), print } as unknown as Window)
    fireEvent.click(screen.getAllByRole("button", { name: "Yazdır" })[1])
    expect(doc.write).toHaveBeenCalledWith(expect.stringContaining("600,00 TL"))
    expect(doc.write).toHaveBeenCalledWith(expect.stringContaining("Onay zamanı: 30.11.2026 14:05"))
    expect(print).toHaveBeenCalled()
    open.mockRestore()
  })
})
