"use client";

import { useActionState, useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CHURCH_TITLES, ROLE_LABELS } from "@/lib/auth/roles";
import { DEPARTMENTS, getDepartment } from "@/lib/departments";
import { cn } from "@/lib/utils";

import { updateUserAccess } from "./actions";
import { SPECIAL_ROLES, type AccessFormState, type AdminUser } from "./schema";

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

type Filter = "todos" | "especiais" | "membros";

export function UsersManager({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("todos");

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return users.filter((u) => {
      const special = u.roles.some((r) => r !== "member");
      if (filter === "especiais" && !special) return false;
      if (filter === "membros" && special) return false;
      return !q || normalize(`${u.full_name} ${u.email} ${u.department ?? ""} ${u.church_title ?? ""}`).includes(q);
    });
  }, [users, query, filter]);

  const specialCount = users.filter((u) => u.roles.some((r) => r !== "member")).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar nome, e-mail, cargo ou depto."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-white/90 pl-9"
          aria-label="Buscar membros"
        />
      </div>

      <div className="flex gap-2" role="group" aria-label="Filtro">
        {(
          [
            ["todos", `Todos (${users.length})`],
            ["especiais", `Com acesso especial (${specialCount})`],
            ["membros", `Só membros (${users.length - specialCount})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              filter === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-white/70 bg-white/85 text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl bg-white/85 p-6 text-center text-sm text-muted-foreground">
          Nenhuma pessoa encontrada.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((user) => (
            <UserRow key={user.id} user={user} isMe={user.id === currentUserId} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UserRow({ user, isMe }: { user: AdminUser; isMe: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AccessFormState, FormData>(updateUserAccess, {});
  const special = user.roles.filter((r) => r !== "member");

  return (
    <li className="rounded-xl border border-white/70 bg-white/90 shadow-sm backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-extrabold text-primary">
          {(user.full_name || user.email).charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {user.church_title && <span className="text-primary">{user.church_title} </span>}
            {user.full_name || "Sem nome"} {isMe && <span className="text-muted-foreground">(você)</span>}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
          <span className="mt-2 flex flex-wrap gap-1">
            {special.length === 0 ? (
              <Badge variant="outline">Membro</Badge>
            ) : (
              special.map((r) => (
                <Badge key={r} variant={r === "admin" ? "default" : "secondary"}>
                  {ROLE_LABELS[r]}
                </Badge>
              ))
            )}
            {(user.departments ?? []).map((slug) => (
              <Badge key={slug} variant="outline">
                {getDepartment(slug)?.name ?? slug}
              </Badge>
            ))}
            {user.department && <Badge variant="outline">{user.department}</Badge>}
          </span>
        </span>
        <ChevronDown
          className={cn("mt-2 size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <form action={action} className="flex flex-col gap-4 border-t px-4 pt-3 pb-4">
          <input type="hidden" name="userId" value={user.id} />
          <p className="text-xs text-muted-foreground">
            Cadastro em {dateFmt.format(new Date(user.created_at))} · Último acesso:{" "}
            {user.last_sign_in_at ? dateFmt.format(new Date(user.last_sign_in_at)) : "nunca"}
          </p>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Acessos especiais</legend>
            <div className="flex flex-wrap gap-2">
              {SPECIAL_ROLES.map((role) => (
                <label key={role} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="roles"
                    value={role}
                    defaultChecked={user.roles.includes(role)}
                    disabled={isMe && role === "admin"}
                    className="peer sr-only"
                  />
                  {isMe && role === "admin" && <input type="hidden" name="roles" value="admin" />}
                  <span className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-sm transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:opacity-70">
                    {ROLE_LABELS[role]}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Sem nenhum marcado, a pessoa fica só como membro. <strong>Administrativo da igreja</strong> responde as
              solicitações dos líderes, resolve choques da agenda e mantém os cultos fixos. <strong>Admin do app</strong> só
              é preciso para dar acessos.
            </p>
          </fieldset>

          <div className="grid gap-2">
            <Label htmlFor={`cargo-${user.id}`}>Cargo</Label>
            <select
              id={`cargo-${user.id}`}
              name="churchTitle"
              defaultValue={user.church_title ?? ""}
              className="h-11 w-full rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
            >
              <option value="">Sem cargo</option>
              {CHURCH_TITLES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">Só identificação: o cargo não muda o que a pessoa acessa.</p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Faz parte de</legend>
            <div className="flex flex-wrap gap-2">
              {DEPARTMENTS.map((d) => (
                <label key={d.slug} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="departments"
                    value={d.slug}
                    defaultChecked={(user.departments ?? []).includes(d.slug)}
                    className="peer sr-only"
                  />
                  <span className="inline-flex items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-sm transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                    {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
                    <img src={d.logo} alt="" className="size-6 rounded-full border bg-white object-cover" />
                    {d.name}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              A pessoa vê os eventos reservados desses departamentos. Pode marcar mais de um.
            </p>
          </fieldset>

          <div className="grid gap-2">
            <Label htmlFor={`dep-${user.id}`}>Outro departamento (texto livre)</Label>
            <Input
              id={`dep-${user.id}`}
              name="department"
              defaultValue={user.department ?? ""}
              placeholder="Ex.: Jovens, Senhoras, Louvor"
              maxLength={60}
            />
          </div>

          {state.error && (
            <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {state.error}
            </p>
          )}
          {state.ok && !pending && (
            <p role="status" className="flex items-center gap-1.5 text-sm text-primary">
              <Check className="size-4" /> Acessos salvos.
            </p>
          )}

          <Button type="submit" disabled={pending}>
            {pending ? "Salvando…" : "Salvar acessos"}
          </Button>
        </form>
      )}
    </li>
  );
}
