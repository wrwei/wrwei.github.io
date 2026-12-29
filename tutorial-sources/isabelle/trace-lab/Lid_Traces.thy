theory Lid_Traces
  imports Isabelle_Tutorial
begin

text \<open>
  Run a finite list of requests. A rejection leaves the state unchanged.
  Angles are mathematical integers. There is no model of motion between states.
\<close>

definition request_angle :: "lid_state \<Rightarrow> int \<Rightarrow> lid_state" where
  "request_angle s t = (if may_open s t then set_lid_angle s t else s)"

lemma request_preserves:
  assumes "lid_invariant s"
  shows "lid_invariant (request_angle s t)"
  using assms opening_preserves_invariant
  by (auto simp: request_angle_def)

fun lid_trace :: "lid_state \<Rightarrow> int list \<Rightarrow> lid_state list" where
  "lid_trace s [] = [s]" |
  "lid_trace s (t # ts) = s # lid_trace (request_angle s t) ts"

value "map lid_angle (lid_trace demo_lid [60, 120, 30, 30])"

lemma example_trace:
  "map lid_angle (lid_trace demo_lid [60, 120, 30, 30]) = [0, 60, 60, 30, 30]"
  by (simp add: demo_lid_def request_angle_def may_open_def
      lid_invariant_def angle_ok_def set_lid_angle_def)

lemma every_state_in_range:
  assumes "lid_invariant s"
  shows "list_all lid_invariant (lid_trace s ts)"
  using assms
proof (induction ts arbitrary: s)
  case Nil
  then show ?case by simp
next
  case (Cons t ts)
  have next_ok: "lid_invariant (request_angle s t)"
    using Cons.prems by (rule request_preserves)
  have rest: "list_all lid_invariant (lid_trace (request_angle s t) ts)"
    using next_ok by (rule Cons.IH)
  from Cons.prems rest show ?case by simp
qed

lemma trace_length:
  "length (lid_trace s ts) = Suc (length ts)"
  by (induction ts arbitrary: s) simp_all

lemma repeated_angle_different_decisions:
  "(\<not> may_open (set_lid_angle demo_lid 60) 120) \<and>
    may_open (set_lid_angle demo_lid 30) 30"
  by (simp add: demo_lid_def may_open_def lid_invariant_def angle_ok_def set_lid_angle_def)

end
