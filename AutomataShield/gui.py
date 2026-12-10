import tkinter as tk
from tkinter import ttk, messagebox
from network_traffic import generate_traffic

# COLORS
BG = "#101827"
PANEL = "#1B293B"
CARD = "#26374B"
GREEN = "#36C98F"
RED = "#F16B70"
BLUE = "#55A7F2"
YELLOW = "#F4C66A"
WHITE = "#F1F5F9"
MUTED = "#9AAABD"

TRANSITIONS = {
    "q0": {"A": "q0", "F": "q1"},
    "q1": {"A": "q0", "F": "q2"},
    "q2": {"A": "q0", "F": "q3"},
    "q3": {"A": "q3", "F": "q3"}
}

STATE_INFO = {
    "q0": "No consecutive suspicious events.",
    "q1": "One consecutive suspicious event.",
    "q2": "Two consecutive suspicious events.",
    "q3": "Three consecutive suspicious events detected."
}

# MAIN WINDOW
root = tk.Tk()
root.title("AutomataShield - Network Attack Simulator")
root.geometry("1180x900")
root.minsize(850, 650)
root.configure(bg=BG)

# SCROLLABLE PAGE
outer = tk.Frame(root, bg=BG)
outer.pack(fill="both", expand=True)

scroll_canvas = tk.Canvas(outer, bg=BG, highlightthickness=0)
scrollbar = ttk.Scrollbar(outer, orient="vertical", command=scroll_canvas.yview)
scroll_canvas.configure(yscrollcommand=scrollbar.set)
scrollbar.pack(side="right", fill="y")
scroll_canvas.pack(side="left", fill="both", expand=True)

page = tk.Frame(scroll_canvas, bg=BG)
page_window = scroll_canvas.create_window((0, 0), window=page, anchor="nw")


def update_scroll(event=None):
    scroll_canvas.configure(scrollregion=scroll_canvas.bbox("all"))


def resize_page(event):
    scroll_canvas.itemconfigure(page_window, width=event.width)


page.bind("<Configure>", update_scroll)
scroll_canvas.bind("<Configure>", resize_page)


def mouse_scroll(event):
    scroll_canvas.yview_scroll(int(-event.delta / 120), "units")


scroll_canvas.bind_all("<MouseWheel>", mouse_scroll)

# STYLING
style = ttk.Style()
style.theme_use("clam")
style.configure(
    "Treeview", background=PANEL, foreground=WHITE,
    fieldbackground=PANEL, rowheight=30,
    font=("Segoe UI", 9), borderwidth=0
)
style.configure(
    "Treeview.Heading", background=CARD, foreground=WHITE,
    font=("Segoe UI", 9, "bold"), padding=8
)
style.map("Treeview", background=[("selected", "#315B50")], foreground=[("selected", WHITE)])


def heading(parent, text):
    tk.Label(parent, text=text, bg=BG, fg=WHITE,
             font=("Segoe UI", 12, "bold")).pack(anchor="w", pady=(0, 8))


def section(parent):
    frame = tk.Frame(parent, bg=PANEL, padx=16, pady=13)
    frame.pack(fill="x", padx=28, pady=8)
    return frame


def button(parent, text, command, color):
    return tk.Button(
        parent, text=text, command=command,
        bg=color, fg="#10251D" if color == GREEN else WHITE,
        activebackground=color, font=("Segoe UI", 9, "bold"),
        relief="flat", padx=14, pady=8, cursor="hand2"
    )

# HEADER
header = tk.Frame(page, bg=BG)
header.pack(fill="x", padx=28, pady=(22, 12))
tk.Label(header, text="AUTOMATASHIELD", bg=BG, fg=GREEN,
         font=("Segoe UI", 25, "bold")).pack(anchor="w")
tk.Label(header, text="Network Attack Pattern Recognition using Finite Automata",
         bg=BG, fg=MUTED, font=("Segoe UI", 10)).pack(anchor="w", pady=3)

# STEP 1: INPUT SELECTION
input_panel = section(page)
heading(input_panel, "01  |  SELECT INPUT")
tk.Label(input_panel, text="Choose how you want to test the DFA.",
         bg=PANEL, fg=MUTED, font=("Segoe UI", 9)).pack(anchor="w")

mode_row = tk.Frame(input_panel, bg=PANEL)
mode_row.pack(fill="x", pady=(12, 8))
mode_var = tk.StringVar(value="Attack")
tk.Label(mode_row, text="Network simulation mode:", bg=PANEL, fg=WHITE,
         font=("Segoe UI", 9)).pack(side="left", padx=(0, 10))
mode_menu = ttk.Combobox(mode_row, textvariable=mode_var,
                         values=["Normal", "Attack", "Random"],
                         state="readonly", width=14)
mode_menu.pack(side="left")
button(mode_row, "RUN NETWORK SIMULATION", lambda: run_network(), GREEN).pack(side="right")

tk.Label(input_panel,
         text="Normal = all A | Attack = guaranteed FFF | Random = randomly generated events",
         bg=PANEL, fg=MUTED, font=("Segoe UI", 8)).pack(anchor="w", pady=(0, 12))
tk.Frame(input_panel, bg="#35465A", height=1).pack(fill="x")

manual_row = tk.Frame(input_panel, bg=PANEL)
manual_row.pack(fill="x", pady=(12, 0))
tk.Label(manual_row, text="Manual DFA input:", bg=PANEL, fg=WHITE,
         font=("Segoe UI", 9, "bold")).pack(side="left", padx=(0, 10))
manual_entry = tk.Entry(manual_row, width=22, font=("Consolas", 11),
                        bg=CARD, fg=WHITE, insertbackground=WHITE, relief="flat")
manual_entry.pack(side="left", ipady=7)
manual_entry.insert(0, "AFFFA")
button(manual_row, "TEST INPUT", lambda: run_manual(), BLUE).pack(side="left", padx=10)
tk.Label(manual_row, text="Use only A and F.", bg=PANEL, fg=MUTED,
         font=("Segoe UI", 8)).pack(side="left")

# STEP 2: TRAFFIC SUMMARY
stats_panel = section(page)
heading(stats_panel, "02  |  INPUT SUMMARY")
stats_row = tk.Frame(stats_panel, bg=PANEL)
stats_row.pack(fill="x")


def create_stat(parent, label, color):
    card = tk.Frame(parent, bg=CARD, padx=14, pady=10)
    tk.Label(card, text=label, bg=CARD, fg=MUTED,
             font=("Segoe UI", 8, "bold")).pack(anchor="w")
    value = tk.Label(card, text="0", bg=CARD, fg=color,
                     font=("Segoe UI", 21, "bold"))
    value.pack(anchor="w", pady=(3, 0))
    return card, value


total_card, total_value = create_stat(stats_row, "TOTAL EVENTS", WHITE)
normal_card, normal_value = create_stat(stats_row, "NORMAL EVENTS (A)", GREEN)
suspicious_card, suspicious_value = create_stat(stats_row, "SUSPICIOUS EVENTS (F)", RED)
for card, value in ((total_card, total_value), (normal_card, normal_value),
                    (suspicious_card, suspicious_value)):
    card.pack(side="left", fill="both", expand=True, padx=(0, 8))

# STEP 3 AND 4: SIDE-BY-SIDE LAYOUT
analysis_row = tk.Frame(page, bg=BG)
analysis_row.pack(fill="x", padx=28, pady=8)
analysis_row.grid_columnconfigure(0, weight=3, uniform="analysis")
analysis_row.grid_columnconfigure(1, weight=2, uniform="analysis")

dfa_panel = tk.Frame(analysis_row, bg=PANEL, padx=16, pady=13)
dfa_panel.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
heading(dfa_panel, "03  |  DFA PROCESSING")
tk.Label(dfa_panel, text="The simulator reads each symbol and moves between states.",
         bg=PANEL, fg=MUTED, font=("Segoe UI", 9)).pack(anchor="w")

legend = tk.Frame(dfa_panel, bg=PANEL)
legend.pack(anchor="w", pady=8)
tk.Label(legend, text="A = Normal event", bg=PANEL, fg=GREEN,
         font=("Segoe UI", 9, "bold")).pack(side="left", padx=(0, 18))
tk.Label(legend, text="F = Suspicious event", bg=PANEL, fg=RED,
         font=("Segoe UI", 9, "bold")).pack(side="left")

# LIVE INPUT STRING DISPLAY
tk.Label(
    dfa_panel,
    text="INPUT STRING  |  CURRENT SYMBOL HIGHLIGHTED",
    bg=PANEL, fg=YELLOW,
    font=("Segoe UI", 9, "bold")
).pack(anchor="w", pady=(8, 4))

input_display = tk.Text(
    dfa_panel,
    height=1,
    font=("Consolas", 16, "bold"),
    bg=CARD,
    fg=WHITE,
    relief="flat",
    padx=10,
    pady=8,
    wrap="none",
    borderwidth=0
)
input_display.pack(fill="x", pady=(0, 8))
input_display.tag_configure(
    "current", foreground="#101827", background=YELLOW
)
input_display.tag_configure("normal", foreground=WHITE)
input_display.config(state="disabled")

def update_input_display(traffic, active_index=None):
    """Show the full DFA input and highlight the symbol being processed."""
    input_display.config(state="normal")
    input_display.delete("1.0", tk.END)

    for i, symbol in enumerate(traffic):
        tag = "current" if i == active_index else "normal"
        input_display.insert(tk.END, symbol, tag)

    input_display.config(state="disabled")

diagram = tk.Canvas(dfa_panel, height=270, bg=PANEL, highlightthickness=0)
diagram.pack(fill="x", pady=5)
positions = {"q0": (65, 115), "q1": (235, 115), "q2": (405, 115), "q3": (575, 115)}
node_items = {}
edge_items = {}


def add_edge(key, points, label, label_position):
    line = diagram.create_line(*points, fill=MUTED, width=2,
                               arrow=tk.LAST, smooth=True, splinesteps=24)
    text = diagram.create_text(*label_position, text=label, fill=WHITE,
                               font=("Segoe UI", 10, "bold"))
    edge_items[key] = (line, text)


# F transitions: q0 -> q1 -> q2 -> q3
add_edge(("q0", "F"), [90, 115, 210, 115], "F", (150, 94))
add_edge(("q1", "F"), [260, 115, 380, 115], "F", (320, 94))
add_edge(("q2", "F"), [430, 115, 550, 115], "F", (490, 94))

# A transitions reset the DFA to q0.
add_edge(("q1", "A"), [235, 140, 220, 195, 80, 195, 65, 140], "A", (150, 185))
add_edge(("q2", "A"), [405, 140, 390, 230, 80, 230, 65, 140], "A", (235, 220))
add_edge(("q0", "A"), [45, 90, 30, 42, 100, 42, 85, 90], "A", (65, 35))
add_edge(("q3", "A,F"), [555, 90, 540, 42, 610, 42, 595, 90], "A,F", (575, 35))


def draw_nodes():
    for state, (x, y) in positions.items():
        if state == "q3":
            diagram.create_oval(x-29, y-29, x+29, y+29, outline=GREEN, width=2)
        outer = diagram.create_oval(x-23, y-23, x+23, y+23,
                                    fill=CARD, outline=MUTED, width=2)
        text = diagram.create_text(x, y, text=state, fill=WHITE,
                                   font=("Segoe UI", 11, "bold"))
        node_items[state] = (outer, text)


draw_nodes()


def highlight_state(state):
    for name, items in node_items.items():
        active = name == state
        diagram.itemconfig(items[0], fill="#245640" if active else CARD,
                           outline=GREEN if active else MUTED,
                           width=3 if active else 2)


def highlight_edge(key):
    for name, items in edge_items.items():
        active = name == key or (name == ("q3", "A,F") and
                                 key in (("q3", "A"), ("q3", "F")))
        diagram.itemconfig(items[0], fill=YELLOW if active else MUTED,
                           width=4 if active else 2)
        diagram.itemconfig(items[1], fill=YELLOW if active else WHITE)


state_description = tk.Label(dfa_panel, text="q0: No consecutive suspicious events.",
                             bg=PANEL, fg=WHITE, font=("Segoe UI", 10))
state_description.pack(anchor="w", pady=5)
progress_label = tk.Label(dfa_panel, text="Waiting for input...", bg=PANEL,
                          fg=YELLOW, font=("Segoe UI", 10, "bold"))
progress_label.pack(anchor="w", pady=3)

# LIVE TRANSITION TRACKER
transition_panel = tk.Frame(dfa_panel, bg=CARD, padx=12, pady=10)
transition_panel.pack(fill="x", pady=(10, 4))
tk.Label(transition_panel, text="LIVE DFA TRANSITION", bg=CARD, fg=YELLOW,
         font=("Segoe UI", 9, "bold")).pack(anchor="w", pady=(0, 8))
transition_row = tk.Frame(transition_panel, bg=CARD)
transition_row.pack(fill="x")


def transition_card(parent, title, initial, color):
    card = tk.Frame(parent, bg=PANEL, padx=8, pady=7)
    card.pack(side="left", fill="both", expand=True, padx=3)
    tk.Label(card, text=title, bg=PANEL, fg=MUTED,
             font=("Segoe UI", 8, "bold")).pack()
    value = tk.Label(card, text=initial, bg=PANEL, fg=color,
                     font=("Segoe UI", 17, "bold"))
    value.pack(pady=(4, 0))
    return value


current_state_value = transition_card(transition_row, "CURRENT STATE", "q0", BLUE)
read_symbol_value = transition_card(transition_row, "READ SYMBOL", "-", YELLOW)
next_state_value = transition_card(transition_row, "NEXT STATE", "-", GREEN)

# STEP 4: RESULT (RIGHT SIDE OF DFA)
result_panel = tk.Frame(analysis_row, bg=PANEL, padx=16, pady=13)
result_panel.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
heading(result_panel, "04  |  DETECTION RESULT")
sequence_label = tk.Label(result_panel, text="DFA INPUT: -", bg=PANEL, fg=GREEN,
                          font=("Consolas", 12, "bold"), wraplength=300, justify="left")
sequence_label.pack(anchor="w", pady=5)

# More visible result status area, without changing the side-by-side layout.
result_status_box = tk.Frame(result_panel, bg=CARD, padx=10, pady=12)
result_status_box.pack(fill="x", pady=5)
result_label = tk.Label(result_status_box, text="WAITING FOR SIMULATION",
                        bg=CARD, fg=MUTED, font=("Segoe UI", 15, "bold"),
                        wraplength=300, justify="left")
result_label.pack(anchor="w")
acceptance_label = tk.Label(
    result_status_box,
    text="DFA STATUS: PENDING",
    bg=CARD, fg=YELLOW,
    font=("Segoe UI", 11, "bold")
)
acceptance_label.pack(anchor="w", pady=(8, 0))
detail_label = tk.Label(result_panel,
                        text="Run a simulation to see the detection result.",
                        bg=PANEL, fg=WHITE, font=("Segoe UI", 9),
                        wraplength=300, justify="left")
detail_label.pack(anchor="w", pady=(5, 0))
reset_row = tk.Frame(result_panel, bg=PANEL)
reset_row.pack(fill="x", pady=(12, 0))
button(reset_row, "RESET SIMULATION", lambda: reset_simulation(), "#52647A").pack(side="right")

# STEP 5: NETWORK TRAFFIC TABLE AT THE END
traffic_panel = section(page)
heading(traffic_panel, "05  |  NETWORK TRAFFIC DETAILS")
tk.Label(traffic_panel,
         text="Each row represents one generated network event and its DFA symbol.",
         bg=PANEL, fg=MUTED, font=("Segoe UI", 9)).pack(anchor="w", pady=(0, 8))
columns = ("Event", "Source IP", "Destination IP", "Port", "Protocol", "Type", "Symbol")
table = ttk.Treeview(traffic_panel, columns=columns, show="headings", height=9)
widths = [55, 140, 140, 65, 80, 100, 60]
for col, width in zip(columns, widths):
    table.heading(col, text=col)
    table.column(col, width=width, anchor="center")
table.tag_configure("Normal", foreground=GREEN)
table.tag_configure("Suspicious", foreground=RED)
table.pack(fill="x")

# SIMULATION LOGIC
current_run = 0


def show_analysis_section():
    """Bring DFA processing and detection result into view after a run starts."""
    root.update_idletasks()
    target_y = analysis_row.winfo_y()
    total_height = max(page.winfo_height(), 1)
    scroll_canvas.yview_moveto(min(target_y / total_height, 1.0))


def clear_table():
    for item in table.get_children():
        table.delete(item)


def reset_simulation():
    global current_run
    current_run += 1
    clear_table()
    total_value.config(text="0")
    normal_value.config(text="0")
    suspicious_value.config(text="0")
    sequence_label.config(text="DFA INPUT: -")
    update_input_display("-")
    progress_label.config(text="Waiting for input...")
    state_description.config(text="q0: No consecutive suspicious events.")
    current_state_value.config(text="q0")
    read_symbol_value.config(text="-")
    next_state_value.config(text="-")
    result_label.config(text="WAITING FOR SIMULATION", fg=MUTED)
    result_status_box.config(bg=CARD)
    result_label.config(bg=CARD)
    acceptance_label.config(text="DFA STATUS: PENDING", bg=CARD, fg=YELLOW)
    detail_label.config(text="Run a simulation to see the detection result.")
    highlight_state("q0")
    highlight_edge(None)


def display_events(events):
    clear_table()
    traffic = ""
    for i, event in enumerate(events, start=1):
        symbol = "A" if event["type"] == "Normal" else "F"
        traffic += symbol
        table.insert("", "end",
                     values=(i, event["source_ip"], event["destination_ip"],
                             event["port"], event["protocol"], event["type"], symbol),
                     tags=(event["type"],))
    update_statistics(traffic)
    return traffic


def update_statistics(traffic):
    total_value.config(text=str(len(traffic)))
    normal_value.config(text=str(traffic.count("A")))
    suspicious_value.config(text=str(traffic.count("F")))


def run_network():
    try:
        events = generate_traffic(10, mode_var.get().lower())
    except Exception as error:
        messagebox.showerror("Simulation Error", str(error))
        return
    traffic = display_events(events)
    root.after(100, show_analysis_section)
    start_animation(traffic)


def run_manual():
    traffic = manual_entry.get().strip().upper()
    if not traffic or any(ch not in "AF" for ch in traffic):
        messagebox.showerror("Invalid Input",
                             "Enter a non-empty sequence containing only A and F.")
        return
    clear_table()
    for i, symbol in enumerate(traffic, start=1):
        event_type = "Normal" if symbol == "A" else "Suspicious"
        table.insert("", "end", values=(i, "-", "-", "-", "-", event_type, symbol),
                     tags=(event_type,))
    update_statistics(traffic)
    root.after(100, show_analysis_section)
    start_animation(traffic)


def start_animation(traffic):
    global current_run
    current_run += 1
    run_id = current_run
    sequence_label.config(text=f"DFA INPUT: {traffic}")
    update_input_display(traffic)
    result_label.config(text="PROCESSING INPUT...", fg=YELLOW)
    result_status_box.config(bg=CARD)
    result_label.config(bg=CARD)
    acceptance_label.config(text="DFA STATUS: PROCESSING", bg=CARD, fg=YELLOW)
    detail_label.config(text="The DFA is reading the input symbols one by one.")
    current_state_value.config(text="q0")
    read_symbol_value.config(text="-")
    next_state_value.config(text="-")

    state_path = ["q0"]
    for symbol in traffic:
        state_path.append(TRANSITIONS[state_path[-1]][symbol])

    highlight_state("q0")
    highlight_edge(None)
    state_description.config(text=STATE_INFO["q0"])

    def process_step(index):
        if run_id != current_run:
            return
        if index >= len(traffic):
            finish_detection(traffic, state_path[-1])
            return

        old_state = state_path[index]
        new_state = state_path[index + 1]
        symbol = traffic[index]
        update_input_display(traffic, index)

        # Update the live transition tracker for this exact DFA step.
        current_state_value.config(text=old_state)
        read_symbol_value.config(text=symbol,
                                 fg=GREEN if symbol == "A" else RED)
        next_state_value.config(text=new_state)

        highlight_edge((old_state, symbol))
        highlight_state(new_state)
        state_description.config(text=f"{new_state}: {STATE_INFO[new_state]}")
        progress_label.config(text=f"Step {index + 1} of {len(traffic)}: "
                                   f"{old_state} --{symbol}--> {new_state}")

        root.after(1200, lambda: process_step(index + 1))

    # Give the viewer time to focus on the input before processing begins.
    root.after(2000, lambda: process_step(0))


def finish_detection(traffic, final_state):
    accepted = final_state == "q3"
    highlight_state(final_state)
    progress_label.config(text=f"Processing complete. Final state: {final_state}")
    state_description.config(text=STATE_INFO[final_state])
    current_state_value.config(text=final_state)
    read_symbol_value.config(text="DONE", fg=YELLOW)
    next_state_value.config(text=final_state)
    update_input_display(traffic)

    if accepted:
        position = traffic.find("FFF") + 1
        result_label.config(text="ATTACK DETECTED", fg=RED)
        result_status_box.config(bg="#4A2634")
        result_label.config(bg="#4A2634")
        acceptance_label.config(
            text="DFA RESULT: ACCEPTED  ✓",
            bg="#4A2634", fg=GREEN
        )
        detail_label.config(text=f"Pattern FFF found from event {position} "
                                 f"to event {position + 2}.\n\n"
                                 "The DFA reached accepting state q3.")
        rows = table.get_children()
        for i in range(position - 1, min(position + 2, len(rows))):
            table.selection_add(rows[i])
    else:
        result_label.config(text="NO ATTACK DETECTED", fg=GREEN)
        result_status_box.config(bg="#1F3D38")
        result_label.config(bg="#1F3D38")
        acceptance_label.config(
            text="DFA RESULT: REJECTED  ✕",
            bg="#1F3D38", fg=RED
        )
        detail_label.config(text=f"Pattern FFF not found. The input ended in {final_state}.\n\n"
                                 "The DFA did not reach accepting state q3.")

# START
highlight_state("q0")
root.mainloop()
