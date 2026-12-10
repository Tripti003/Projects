
print("====================================")
print("          AUTOMATASHIELD")
print(" Network Attack Pattern Recognition")
print("====================================")

print("\nDetection Pattern: FFF")
print("A = Normal Event")
print("F = Suspicious Event")

# DFA transitions
transitions = {
    "q0": {"A": "q0", "F": "q1"},
    "q1": {"A": "q0", "F": "q2"},
    "q2": {"A": "q0", "F": "q3"},
    "q3": {"A": "q3", "F": "q3"}
}

# State descriptions
state_names = {
    "q0": "Normal State",
    "q1": "One suspicious event",
    "q2": "Two consecutive suspicious events",
    "q3": "Attack pattern detected"
}

# Repeat simulation
while True:

    traffic = input("\nEnter Network Traffic Pattern: ").upper()

    # Input validation
    if not traffic or not all(symbol in "AF" for symbol in traffic):
        print("\nInvalid input! Enter only A and F.")

    else:
        # Initialize DFA
        state = "q0"

        print("\nDFA Simulation Started")
        print("Initial State:", state, "-", state_names[state])
        print("\nState Transitions:")

        # Process each symbol
        for step, symbol in enumerate(traffic, start=1):
            state = transitions[state][symbol]

            print("Step", step, ":", symbol, "->", state,
                  "(", state_names[state], ")")

        # Display final result
        print("\n====================================")

        if state == "q3":
            print("Result: ACCEPTED")
            print("Suspicious attack pattern detected!")
        else:
            print("Result: REJECTED")
            print("No suspicious attack pattern detected.")

        print("====================================")

    # Replay option
    choice = input("\nRun another simulation? (Y/N): ").upper()

    if choice != "Y":
        print("\nAutomataShield Simulation Terminated.")
        break
