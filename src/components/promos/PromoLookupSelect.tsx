"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import Paper, { type PaperProps } from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import type { LookupOption } from "@/types/promo";
import { lookupPromoMaster, type PromoLookup } from "@/services/promoService";

function optionLabel(option: LookupOption) {
  return [option.label, option.code && option.code !== option.label ? option.code : "", option.branchLabel]
    .filter(Boolean).join(" · ");
}

function LookupPaper({ children, footer, ...props }: PaperProps & { footer?: ReactNode }) {
  return <Paper {...props}>{children}{footer}</Paper>;
}

type LookupProps = {
  id: string;
  token: string;
  kind: PromoLookup;
  label: string;
  error?: string;
  keepParentOpen?: boolean;
} & (
  | { multiple?: false; value?: LookupOption | null; onSelect: (option: LookupOption | null) => void }
  | { multiple: true; value: LookupOption[]; optionKey?: (option: LookupOption) => string; onToggle: (option: LookupOption) => void }
);

export default function PromoLookupSelect(props: LookupProps) {
  const { id, token, kind, label, error, keepParentOpen, multiple = false } = props;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [options, setOptions] = useState<LookupOption[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setLookupError("");
    if (page === 1) setOptions([]);
    const timer = window.setTimeout(() => {
      void lookupPromoMaster(token, kind, search, page, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setOptions((previous) => {
            if (page === 1) return result.options;
            const seen = new Set(previous.map(({ id }) => id));
            return [...previous, ...result.options.filter(({ id }) => !seen.has(id))];
          });
          setHasNext(result.hasNext);
        })
        .catch((cause: Error) => {
          if (!controller.signal.aborted) setLookupError(cause.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, token, kind, search, page, retry]);

  const optionKey = props.multiple && props.optionKey ? props.optionKey : (option: LookupOption) => option.id;
  const loadMore = open && hasNext && (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => { setHasNext(false); setPage((current) => current + 1); }}
      className="mt-1 rounded p-2 text-sm text-red-700 focus-visible:ring-2 focus-visible:ring-red-500"
    >
      Muat lebih banyak
    </button>
  );
  const popupFooter = multiple ? { footer: loadMore } : {};

  return (
    <div className="min-w-0">
      <Autocomplete<LookupOption, boolean, boolean>
        id={id}
        size="small"
        open={open}
        multiple={multiple}
        disableCloseOnSelect={multiple}
        disableClearable={multiple}
        inputValue={open ? search : !props.multiple && props.value ? optionLabel(props.value) : ""}
        sx={{
          "& .MuiOutlinedInput-root": { borderRadius: "0.75rem", bgcolor: "white", fontSize: "0.875rem" },
          "& .MuiOutlinedInput-root:not(.Mui-error) .MuiOutlinedInput-notchedOutline": { borderColor: "var(--color-gray-200)" },
          "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "var(--color-red-500)" },
          "& .MuiInputLabel-root.Mui-focused:not(.Mui-error)": { color: "var(--color-red-600)" },
        }}
        onOpen={() => { setPage(1); setOpen(true); }}
        onClose={() => { setOpen(false); setSearch(""); }}
        onInputChange={(_, input, reason) => {
          if ((reason === "input" || reason === "clear") && input !== search) {
            setOptions([]);
            setHasNext(false);
            setPage(1);
            setSearch(input);
          }
        }}
        options={options}
        filterOptions={(items) => items}
        getOptionKey={optionKey}
        getOptionLabel={optionLabel}
        isOptionEqualToValue={(option, current) => optionKey(option) === optionKey(current)}
        value={props.value ?? null}
        onChange={(_, selection, reason, details) => {
          if (props.multiple) {
            if (details && (reason === "selectOption" || reason === "removeOption")) props.onToggle(details.option);
          } else if (!Array.isArray(selection)) {
            props.onSelect(selection);
          }
        }}
        onKeyDown={(event) => {
          // The selected rows are displayed below the search field.
          if (multiple && !search && (event.key === "Backspace" || event.key === "Delete")) {
            event.defaultMuiPrevented = true;
          }
        }}
        renderValue={multiple ? () => null : undefined}
        renderOption={multiple ? ({ key, ...optionProps }, option, { selected }) => (
          <li key={key} {...optionProps}>
            {selected
              ? <CheckBoxIcon fontSize="small" className="mr-2 shrink-0 text-red-600" />
              : <CheckBoxOutlineBlankIcon fontSize="small" className="mr-2 shrink-0 text-gray-500" />}
            <span className="min-w-0">{optionLabel(option)}</span>
          </li>
        ) : undefined}
        loading={loading}
        loadingText="Memuat pilihan…"
        noOptionsText={lookupError || "Tidak ada hasil."}
        slots={{ paper: multiple ? LookupPaper : undefined }}
        slotProps={{
          paper: {
            ...popupFooter,
            sx: { borderRadius: "0.75rem", fontSize: "0.875rem", containerType: multiple ? "inline-size" : undefined },
            onMouseDown: keepParentOpen ? (event: MouseEvent<HTMLElement>) => event.stopPropagation() : undefined,
          },
          listbox: {
            sx: multiple ? {
              display: "grid",
              alignContent: "start",
              gridTemplateColumns: "minmax(0, 1fr)",
              maxHeight: "min(40vh, 14rem)",
              "@container (min-width: 28rem)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
              "@container (min-width: 44rem)": { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
              "& .MuiAutocomplete-option": { overflowWrap: "anywhere" },
            } : undefined,
            onScroll: (event) => {
              const list = event.currentTarget;
              if (hasNext && !loading && !lookupError && list.scrollHeight - list.scrollTop - list.clientHeight < 48) {
                setHasNext(false);
                setPage((current) => current + 1);
              }
            },
          },
        }}
        renderInput={(params) => <TextField {...params} label={label} error={Boolean(error)} helperText={error} />}
      />
      {lookupError && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {lookupError}{" "}
          <button type="button" className="underline" onClick={() => { setRetry((current) => current + 1); setOpen(true); }}>
            Coba lagi
          </button>
        </p>
      )}
      {!multiple && loadMore}
    </div>
  );
}
