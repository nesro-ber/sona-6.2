import { useState } from "react";
import {
  useStructures, useFonctions,
  useCreateStructure, useUpdateStructure, useDeleteStructure,
  useCreateFonction, useUpdateFonction, useDeleteFonction,
  type LaravelStructure, type LaravelFonction,
} from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Building2, Plus, Pencil, Trash2, Network, Briefcase } from "lucide-react";

const DIRECTION_GENERALE_ID = 11;

/* ── small confirm dialog ─────────────────────────────── */
function ConfirmDelete({ open, label, onConfirm, onCancel, isPending }: {
  open: boolean; label: string;
  onConfirm: () => void; onCancel: () => void; isPending: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onCancel(); }}>
      <DialogContent className="sm:max-w-[380px] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogDescription>
            Supprimer <span className="font-semibold">"{label}"</span> ? Cette action est irréversible.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onCancel} className="rounded-xl">Annuler</Button>
          <Button
            data-testid="button-confirm-delete"
            variant="destructive"
            onClick={onConfirm}
            disabled={isPending}
            className="rounded-xl"
          >
            {isPending ? "Suppression..." : "Supprimer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ═══════════════════════════════════════════════════════
   DIRECTIONS TAB
════════════════════════════════════════════════════════ */
function DirectionsTab({ structures }: { structures: LaravelStructure[] }) {
  const directions = structures.filter(s => s.parent_id === DIRECTION_GENERALE_ID);
  const { mutate: create, isPending: creating } = useCreateStructure();
  const { mutate: update, isPending: updating } = useUpdateStructure();
  const { mutate: del,    isPending: deleting } = useDeleteStructure();

  const [addOpen,  setAddOpen]  = useState(false);
  const [editItem, setEditItem] = useState<LaravelStructure | null>(null);
  const [deleteItem, setDeleteItem] = useState<LaravelStructure | null>(null);
  const [designation, setDesignation] = useState("");

  const openAdd = () => { setDesignation(""); setAddOpen(true); };
  const openEdit = (s: LaravelStructure) => { setDesignation(s.designation); setEditItem(s); };

  const handleSave = () => {
    if (!designation.trim()) return;
    if (editItem) {
      update({ id: editItem.id, data: { designation: designation.trim() } }, {
        onSuccess: () => { setEditItem(null); setDesignation(""); },
      });
    } else {
      create({ designation: designation.trim(), parent_id: DIRECTION_GENERALE_ID }, {
        onSuccess: () => { setAddOpen(false); setDesignation(""); },
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{directions.length} direction(s)</p>
        <Button
          data-testid="button-add-direction"
          onClick={openAdd}
          className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl text-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" /> Ajouter
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
        {directions.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">Aucune direction.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">ID</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Désignation</th>
                <th className="px-5 py-3 text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {directions.map(d => (
                <tr key={d.id} data-testid={`row-direction-${d.id}`} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-5 py-3 font-mono text-gray-400 text-xs">#{d.id}</td>
                  <td className="px-5 py-3 font-medium text-gray-800">{d.designation}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        data-testid={`button-edit-direction-${d.id}`}
                        onClick={() => openEdit(d)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`button-delete-direction-${d.id}`}
                        onClick={() => setDeleteItem(d)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit dialog */}
      <Dialog open={addOpen || !!editItem} onOpenChange={v => { if (!v) { setAddOpen(false); setEditItem(null); } }}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editItem ? "Modifier la direction" : "Ajouter une direction"}</DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Désignation</label>
            <Input
              data-testid="input-direction-designation"
              value={designation}
              onChange={e => setDesignation(e.target.value)}
              placeholder="Ex: DIRECTION INFORMATIQUE"
              className="rounded-xl"
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setAddOpen(false); setEditItem(null); }} className="rounded-xl">Annuler</Button>
            <Button
              data-testid="button-save-direction"
              onClick={handleSave}
              disabled={!designation.trim() || creating || updating}
              className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl"
            >
              {creating || updating ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={!!deleteItem}
        label={deleteItem?.designation ?? ""}
        onConfirm={() => deleteItem && del(deleteItem.id, { onSuccess: () => setDeleteItem(null) })}
        onCancel={() => setDeleteItem(null)}
        isPending={deleting}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STRUCTURES TAB
════════════════════════════════════════════════════════ */
function StructuresTab({ structures }: { structures: LaravelStructure[] }) {
  const directions  = structures.filter(s => s.parent_id === DIRECTION_GENERALE_ID);
  const depts       = structures.filter(s => s.parent_id !== DIRECTION_GENERALE_ID && s.parent_id !== null && s.id !== DIRECTION_GENERALE_ID);

  const { mutate: create, isPending: creating } = useCreateStructure();
  const { mutate: update, isPending: updating } = useUpdateStructure();
  const { mutate: del,    isPending: deleting } = useDeleteStructure();

  const [addOpen,    setAddOpen]    = useState(false);
  const [editItem,   setEditItem]   = useState<LaravelStructure | null>(null);
  const [deleteItem, setDeleteItem] = useState<LaravelStructure | null>(null);
  const [designation, setDesignation] = useState("");
  const [parentId,    setParentId]    = useState<string>("");

  const openAdd = () => { setDesignation(""); setParentId(""); setAddOpen(true); };
  const openEdit = (s: LaravelStructure) => {
    setDesignation(s.designation);
    setParentId(s.parent_id != null ? String(s.parent_id) : "");
    setEditItem(s);
  };

  const handleSave = () => {
    if (!designation.trim() || !parentId) return;
    const pid = Number(parentId);
    if (editItem) {
      update({ id: editItem.id, data: { designation: designation.trim(), parent_id: pid } }, {
        onSuccess: () => { setEditItem(null); setDesignation(""); setParentId(""); },
      });
    } else {
      create({ designation: designation.trim(), parent_id: pid }, {
        onSuccess: () => { setAddOpen(false); setDesignation(""); setParentId(""); },
      });
    }
  };

  const directionLabel = (parentId: number | null) =>
    directions.find(d => d.id === parentId)?.designation ?? `#${parentId}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{depts.length} structure(s)</p>
        <Button
          data-testid="button-add-structure"
          onClick={openAdd}
          className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl text-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" /> Ajouter
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
        {depts.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">Aucune structure.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">ID</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Désignation</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Direction</th>
                <th className="px-5 py-3 text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {depts.map(s => (
                <tr key={s.id} data-testid={`row-structure-${s.id}`} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-5 py-3 font-mono text-gray-400 text-xs">#{s.id}</td>
                  <td className="px-5 py-3 font-medium text-gray-800">{s.designation}</td>
                  <td className="px-5 py-3 text-gray-500 text-xs">{directionLabel(s.parent_id)}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        data-testid={`button-edit-structure-${s.id}`}
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`button-delete-structure-${s.id}`}
                        onClick={() => setDeleteItem(s)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit dialog */}
      <Dialog open={addOpen || !!editItem} onOpenChange={v => { if (!v) { setAddOpen(false); setEditItem(null); } }}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editItem ? "Modifier la structure" : "Ajouter une structure"}</DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Désignation</label>
              <Input
                data-testid="input-structure-designation"
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                placeholder="Ex: DÉPARTEMENT DÉVELOPPEMENT"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Direction parente</label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger data-testid="select-structure-parent" className="rounded-xl">
                  <SelectValue placeholder="Sélectionner une direction" />
                </SelectTrigger>
                <SelectContent>
                  {directions.map(d => (
                    <SelectItem key={d.id} value={String(d.id)}>{d.designation}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setAddOpen(false); setEditItem(null); }} className="rounded-xl">Annuler</Button>
            <Button
              data-testid="button-save-structure"
              onClick={handleSave}
              disabled={!designation.trim() || !parentId || creating || updating}
              className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl"
            >
              {creating || updating ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={!!deleteItem}
        label={deleteItem?.designation ?? ""}
        onConfirm={() => deleteItem && del(deleteItem.id, { onSuccess: () => setDeleteItem(null) })}
        onCancel={() => setDeleteItem(null)}
        isPending={deleting}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   FONCTIONS TAB
════════════════════════════════════════════════════════ */
function FonctionsTab({ fonctions }: { fonctions: LaravelFonction[] }) {
  const { mutate: create, isPending: creating } = useCreateFonction();
  const { mutate: update, isPending: updating } = useUpdateFonction();
  const { mutate: del,    isPending: deleting } = useDeleteFonction();

  const [addOpen,    setAddOpen]    = useState(false);
  const [editItem,   setEditItem]   = useState<LaravelFonction | null>(null);
  const [deleteItem, setDeleteItem] = useState<LaravelFonction | null>(null);
  const [designation, setDesignation] = useState("");

  const openAdd  = () => { setDesignation(""); setAddOpen(true); };
  const openEdit = (f: LaravelFonction) => { setDesignation(f.designation); setEditItem(f); };

  const handleSave = () => {
    if (!designation.trim()) return;
    if (editItem) {
      update({ id: editItem.id, data: { designation: designation.trim() } }, {
        onSuccess: () => { setEditItem(null); setDesignation(""); },
      });
    } else {
      create({ designation: designation.trim() }, {
        onSuccess: () => { setAddOpen(false); setDesignation(""); },
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{fonctions.length} fonction(s)</p>
        <Button
          data-testid="button-add-fonction"
          onClick={openAdd}
          className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl text-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" /> Ajouter
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
        {fonctions.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">Aucune fonction.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">ID</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Désignation</th>
                <th className="px-5 py-3 text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fonctions.map(f => (
                <tr key={f.id} data-testid={`row-fonction-${f.id}`} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-5 py-3 font-mono text-gray-400 text-xs">#{f.id}</td>
                  <td className="px-5 py-3 font-medium text-gray-800">{f.designation}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        data-testid={`button-edit-fonction-${f.id}`}
                        onClick={() => openEdit(f)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`button-delete-fonction-${f.id}`}
                        onClick={() => setDeleteItem(f)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit dialog */}
      <Dialog open={addOpen || !!editItem} onOpenChange={v => { if (!v) { setAddOpen(false); setEditItem(null); } }}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editItem ? "Modifier la fonction" : "Ajouter une fonction"}</DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Désignation</label>
            <Input
              data-testid="input-fonction-designation"
              value={designation}
              onChange={e => setDesignation(e.target.value)}
              placeholder="Ex: ING ETUD DEV INFORMATIQUE"
              className="rounded-xl"
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setAddOpen(false); setEditItem(null); }} className="rounded-xl">Annuler</Button>
            <Button
              data-testid="button-save-fonction"
              onClick={handleSave}
              disabled={!designation.trim() || creating || updating}
              className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl"
            >
              {creating || updating ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={!!deleteItem}
        label={deleteItem?.designation ?? ""}
        onConfirm={() => deleteItem && del(deleteItem.id, { onSuccess: () => setDeleteItem(null) })}
        onCancel={() => setDeleteItem(null)}
        isPending={deleting}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN PAGE
════════════════════════════════════════════════════════ */
export function GestionStructurePage() {
  const { data: structures = [], isLoading: loadingStructures } = useStructures();
  const { data: fonctions  = [], isLoading: loadingFonctions  } = useFonctions();

  const isLoading = loadingStructures || loadingFonctions;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Structures</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Gérez les directions,départements et fonctions de l'entreprise.
        </p>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-gray-400 text-sm">Chargement...</div>
      ) : (
        <Tabs defaultValue="directions">
          <TabsList className="bg-gray-100 rounded-xl p-1 mb-6">
            <TabsTrigger value="directions" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Building2 className="h-4 w-4" /> Directions
            </TabsTrigger>
            <TabsTrigger value="structures" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Network className="h-4 w-4" /> Départements
            </TabsTrigger>
            <TabsTrigger value="fonctions" className="rounded-lg gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Briefcase className="h-4 w-4" /> Fonctions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="directions">
            <DirectionsTab structures={structures} />
          </TabsContent>
          <TabsContent value="structures">
            <StructuresTab structures={structures} />
          </TabsContent>
          <TabsContent value="fonctions">
            <FonctionsTab fonctions={fonctions} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
