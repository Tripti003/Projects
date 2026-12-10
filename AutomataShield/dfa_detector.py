
def detect_attack(traffic, events):

    transitions = {
        "q0": {"A": "q0", "F": "q1"},
        "q1": {"A": "q0", "F": "q2"},
        "q2": {"A": "q0", "F": "q3"},
        "q3": {"A": "q3", "F": "q3"}
    }

    state = "q0"
    attack_position = None

    print("\nAUTOMATASHIELD - DFA DETECTION")
    print("=" * 45)
    print("Initial State:", state)

    for step, symbol in enumerate(traffic, start=1):

        state = transitions[state][symbol]

        print("Step", step, ":", symbol, "->", state)

        if state == "q3" and attack_position is None:
            attack_position = step - 2

    print("\nFinal State:", state)
    print("\nATTACK DETECTION REPORT")
    print("-" * 35)

    if attack_position is not None:

        print("Status: ATTACK DETECTED")
        print("Pattern: FFF")
        print("Starting Event:", attack_position)
        print("Ending Event:", attack_position + 2)

        print("\nSUSPICIOUS EVENT DETAILS")
        print("-" * 35)

        for i in range(attack_position - 1, attack_position + 2):

            event = events[i]

            print("\nEvent:", i + 1)
            print("Source IP:", event["source_ip"])
            print("Destination IP:", event["destination_ip"])
            print("Port:", event["port"])
            print("Protocol:", event["protocol"])

        return True

    else:

        print("Status: NO ATTACK DETECTED")
        print("Pattern FFF not found.")

        return False
