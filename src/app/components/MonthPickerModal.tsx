"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

export default function MonthPickerModal({
    open,
    initial,
    onClose,
    onPick,
}: {
    open: boolean;
    initial: Date;
    onClose: () => void;
    onPick: (firstOfMonth: Date) => void;
}) {
    const [cursor, setCursor] = useState(
        new Date(initial.getFullYear(), initial.getMonth(), 1)
    );

    if (!open) return null;

    const y = cursor.getFullYear();
    const months = Array.from({ length: 12 }, (_, m) =>
        new Date(y, m, 1).toLocaleString(undefined, { month: "long" })
    );

    return (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl glass glass-border p-4">
                <div className="mb-3 flex items-center justify-between">
                    <button
                        className="grid h-8 w-8 place-items-center rounded-lg ring-1 ring-white/15 bg-white/5 text-white/90 hover:bg-white/10"
                        onClick={() => setCursor(c => new Date(c.getFullYear() - 1, c.getMonth(), 1))}
                        aria-label="Prev year"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="text-sm font-semibold text-white/90">
                        {y}
                    </div>
                    <button
                        className="grid h-8 w-8 place-items-center rounded-lg ring-1 ring-white/15 bg-white/5 text-white/90 hover:bg-white/10"
                        onClick={() => setCursor(c => new Date(c.getFullYear() + 1, c.getMonth(), 1))}
                        aria-label="Next year"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                    {months.map((label, m) => (
                        <button
                            key={m}
                            onClick={() => {
                                onPick(new Date(y, m, 1));
                                onClose();
                            }}
                            className="rounded-xl px-3 py-3 ring-1 ring-white/15 bg-white/5 text-white/90 hover:bg-white/10 text-sm"
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={onClose}
                        className="rounded-lg px-3 py-1.5 ring-1 ring-white/15 bg-white/5 text-white/90 hover:bg-white/10 text-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
