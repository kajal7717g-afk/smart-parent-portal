import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Users, Mail, Phone, GraduationCap, Loader2, Search } from "lucide-react";

export default function ManageParents() {
    const qc = useQueryClient();
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "" });
    const [isCreating, setIsCreating] = useState(false);

    const { data: parents = [], isLoading } = useQuery({
        queryKey: ["admin-parents"],
        queryFn: async () => {
            const { data } = await supabase
                .from("profiles")
                .select("*, students(id, name, class, section)")
                .eq("role", "parent")
                .order("created_at", { ascending: false });
            return data ?? [];
        },
    });

    const filtered = parents.filter((p: any) =>
        p.full_name.toLowerCase().includes(search.toLowerCase()) ||
        p.email.toLowerCase().includes(search.toLowerCase())
    );

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.full_name || !form.email || !form.password) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsCreating(true);
        try {
            // Step 1: Sign up the parent
            const { data, error } = await supabase.auth.signUp({
                email: form.email,
                password: form.password,
                options: {
                    data: { full_name: form.full_name, role: "parent" },
                },
            });

            if (error) throw error;
            if (!data.user) throw new Error("User creation failed");

            // Step 2: Auto-confirm the email via SQL (admin bypass)
            const { error: confirmError } = await supabase.rpc("admin_confirm_user", {
                user_email: form.email,
            });

            // If RPC doesn't exist, fall back silently (email confirm disabled in dashboard)
            if (confirmError) {
                console.warn("Auto-confirm RPC not available:", confirmError.message);
            }

            // Step 3: Update phone if provided
            if (form.phone) {
                await supabase
                    .from("profiles")
                    .update({ phone: form.phone })
                    .eq("user_id", data.user.id);
            }

            toast.success(`✅ Parent account created for ${form.email}. They can login immediately.`);
            setForm({ full_name: "", email: "", phone: "", password: "" });
            setOpen(false);
            qc.invalidateQueries({ queryKey: ["admin-parents"] });
        } catch (err: any) {
            toast.error(err.message || "Failed to create parent account");
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Manage Parents</h1>
                    <p className="text-gray-500 mt-1">{parents.length} parent accounts registered</p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
                            <Plus className="w-4 h-4" /> Add Parent
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Create Parent Account</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleCreate} className="space-y-4 mt-2">
                            <div className="space-y-2">
                                <Label>Full Name *</Label>
                                <Input placeholder="Parent's full name" value={form.full_name}
                                    onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Email Address *</Label>
                                <Input type="email" placeholder="parent@email.com" value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Phone Number</Label>
                                <Input placeholder="+91 98765 43210" value={form.phone}
                                    onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Temporary Password *</Label>
                                <Input type="password" placeholder="Min 6 characters" value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })} />
                                <p className="text-xs text-gray-500">Parent will use this to log in. Ask them to change it.</p>
                            </div>
                            <Button type="submit" disabled={isCreating} className="w-full bg-violet-600 hover:bg-violet-700 text-white">
                                {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Account"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Search */}
            <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-10" placeholder="Search by name or email..." value={search}
                    onChange={(e) => setSearch(e.target.value)} />
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Parent</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Children</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {isLoading && (
                            <tr><td colSpan={4} className="text-center py-12 text-gray-400"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                        )}
                        {!isLoading && filtered.length === 0 && (
                            <tr><td colSpan={4} className="text-center py-12 text-gray-400">
                                <Users className="w-12 h-12 mx-auto mb-2 opacity-30" />
                                <p>No parents found</p>
                            </td></tr>
                        )}
                        {filtered.map((parent: any) => (
                            <tr key={parent.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                                            <span className="text-sm font-bold text-violet-600">{parent.full_name.charAt(0)}</span>
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{parent.full_name}</p>
                                            <p className="text-xs text-gray-500">{parent.id.slice(0, 8)}...</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="space-y-1">
                                        <p className="text-sm text-gray-700 flex items-center gap-1"><Mail className="w-3 h-3" />{parent.email}</p>
                                        {parent.phone && <p className="text-sm text-gray-500 flex items-center gap-1"><Phone className="w-3 h-3" />{parent.phone}</p>}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {parent.students?.length === 0 && <span className="text-xs text-gray-400">No students</span>}
                                        {parent.students?.map((s: any) => (
                                            <span key={s.id} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full flex items-center gap-1">
                                                <GraduationCap className="w-3 h-3" />{s.name} (Cl. {s.class})
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {new Date(parent.created_at).toLocaleDateString("en-IN")}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
