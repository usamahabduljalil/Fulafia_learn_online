import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { EngagementMode } from "@/types/domain";

interface ScheduleSessionDialogProps {
  classId: string;
  onSessionScheduled: () => void;
}

export const ScheduleSessionDialog = ({ classId, onSessionScheduled }: ScheduleSessionDialogProps) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [engagementMode, setEngagementMode] = useState<EngagementMode>("lecture");
  const [researchEnabled, setResearchEnabled] = useState(false);
  const [researchGroup, setResearchGroup] = useState("");
  const [condition, setCondition] = useState("enabled");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`);

      const { error } = await supabase
        .from('class_sessions')
        .insert({
          class_id: classId,
          title,
          scheduled_at: scheduledAt.toISOString(),
          duration_minutes: parseInt(duration),
          status: 'scheduled',
          engagement_mode: engagementMode,
          research_enabled: researchEnabled,
          research_group: researchEnabled ? researchGroup.trim() : null,
          feedback_condition: researchEnabled ? condition : "enabled",
        });

      if (error) throw error;

      toast({
        title: "Session scheduled!",
        description: `${title} has been scheduled successfully.`,
      });

      setTitle("");
      setScheduledDate("");
      setScheduledTime("");
      setDuration("60");
      setEngagementMode("lecture");
      setResearchEnabled(false); setResearchGroup(""); setCondition("enabled");
      setOpen(false);
      onSessionScheduled();
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Could not schedule the session.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Calendar className="h-4 w-4" />
          Schedule Session
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule New Session</DialogTitle>
          <DialogDescription>
            Set up a new live session for this class
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Session Title</Label>
            <Input
              id="title"
              placeholder="e.g., Week 5: Data Structures"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min="15"
              max="300"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Engagement mode</Label>
            <Select value={engagementMode} onValueChange={(value: EngagementMode) => setEngagementMode(value)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="lecture">Lecture — attention and focus</SelectItem><SelectItem value="interactive">Interactive — includes speaking participation</SelectItem></SelectContent>
            </Select>
          </div>
          <fieldset className="space-y-2 rounded border p-3">
            <legend className="px-1 text-sm font-medium">Research session</legend>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={researchEnabled} onChange={e=>setResearchEnabled(e.target.checked)} />I confirm this session is covered by the study approval and participant consent.</label>
            {researchEnabled && <><Label htmlFor="research-group">Study group code (no names)</Label><Input id="research-group" required maxLength={40} value={researchGroup} onChange={e=>setResearchGroup(e.target.value)} placeholder="G1"/><Label htmlFor="feedback-condition">Feedback condition</Label><select id="feedback-condition" className="w-full rounded border bg-background p-2" value={condition} onChange={e=>setCondition(e.target.value)}><option value="enabled">Feedback enabled</option><option value="shadow">Shadow only — no nudges or alerts</option></select><p className="text-xs text-muted-foreground">Condition and scoring mode are locked once the session starts. Export observations within 30 days.</p></>}
          </fieldset>
          <Button type="submit" className="w-full" disabled={isLoading || (researchEnabled && !researchGroup.trim())}>
            {isLoading ? "Scheduling..." : "Schedule Session"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
