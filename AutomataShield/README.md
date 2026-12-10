# AutomataShield

### A Finite Automata-Based Network Attack Pattern Recognition System

AutomataShield is a desktop-based educational simulator that
demonstrates how **Deterministic Finite Automata (DFA)** can be used to
recognize a suspicious pattern in a sequence of network events.

The simulator generates or accepts a sequence of events, converts them
into DFA input symbols, and processes the sequence step by step. It
reports whether the target pattern is found.

> **Note:** AutomataShield is an educational simulation. It uses
> generated/supplied event sequences and does not capture live network
> traffic or provide real-world intrusion detection.

## Features

-   Graphical desktop interface built with Python and Tkinter.
-   Normal, attack-oriented, random, and manual input modes (as provided
    by the application).
-   Step-by-step DFA transition animation.
-   Live display of the current state, input symbol, and next state.
-   Visual indication of accepted and rejected input.
-   Traffic/event table showing the generated or processed sequence.
-   JFLAP DFA file included for viewing the automaton.

## How the DFA Works

The input alphabet is:

  Symbol   Meaning
  -------- ------------------
  `A`      Normal event
  `F`      Suspicious event

The DFA looks for **three consecutive suspicious events: `FFF`**.

  State              Input `A`   Input `F`
  ------------------ ----------- -----------
  `q0` (initial)     `q0`        `q1`
  `q1`               `q0`        `q2`
  `q2`               `q0`        `q3`
  `q3` (accepting)   `q3`        `q3`

-   `q0` is the initial state.
-   `q3` is the accepting state.
-   If the DFA reaches `q3`, the input is **ACCEPTED** and the simulator
    reports **ATTACK DETECTED**.
-   If the input ends before reaching `q3`, it is **REJECTED** and the
    simulator reports **NO ATTACK DETECTED**.

The accepting state is absorbing, so once `FFF` has been detected, the
DFA remains in `q3`.

## Project Files

Keep the Python files and the JFLAP file together in the same project
folder. The core files are:

  -----------------------------------------------------------------------
  File                                Purpose
  ----------------------------------- -----------------------------------
  `gui.py`                            Starts the graphical user interface

  `network_traffic.py`                Generates the simulated network
                                      event sequence

  `traffic_classifier.py`             Classifies events into DFA symbols

  `dfa_detector.py`                   Implements the DFA detection logic

  `simulation.py`                     Supports the simulation workflow

  `main.py`                           Command-line/main program entry
                                      point, if used

  `AutomataShield.jff`                DFA model for JFLAP
  -----------------------------------------------------------------------

The application may contain additional supporting files; keep any files
imported or used by the code.

## Requirements

-   Windows, macOS, or Linux
-   Python 3
-   Tkinter (usually included with standard Python installations)

## Run the Application

1.  Download or clone this repository.
2.  Extract the project, if downloaded as a ZIP file.
3.  Open a terminal or PowerShell in the project folder.
4.  Run:

``` bash
python gui.py
```

If your system uses the `py` launcher on Windows, you can also try:

``` powershell
py gui.py
```

## Example

-   Input: `AFAFFF`

-   The sequence contains `FFF`.

-   The DFA reaches `q3`.

-   Result: **ACCEPTED --- ATTACK DETECTED**

-   Input: `AFAFA`

-   The sequence does not contain `FFF`.

-   The DFA does not reach `q3`.

-   Result: **REJECTED --- NO ATTACK DETECTED**

## Academic Purpose

This project demonstrates the application of finite automata to a
simplified network-security pattern-recognition problem. It illustrates
states, transitions, input symbols, accepting states, and string
acceptance through an interactive simulation.

## Team

Add your team members' names and academic details here.
