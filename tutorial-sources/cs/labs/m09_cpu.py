"""An 8-bit teaching CPU. Each instruction is an (opcode, integer) pair."""


def run(program):
    pc, acc, memory = 0, 0, [0] * 8
    for _ in range(100):
        if not 0 <= pc < len(program):
            raise ValueError("program counter out of bounds")
        op, operand = program[pc]
        if type(operand) is not int:
            raise ValueError("integer operand required")
        # Print the state before this instruction takes effect.
        print(f"pc={pc} acc={acc:3} execute={op} {operand}")
        pc += 1
        if op == "SET":
            acc = operand % 256
        elif op == "ADD":
            acc = (acc + operand) % 256
        elif op == "STORE":
            if not 0 <= operand < len(memory):
                raise ValueError("invalid address")
            memory[operand] = acc
        elif op == "HALT":
            return memory  # The integer operand is a placeholder.
        else:
            raise ValueError("unknown instruction")
    raise RuntimeError("step limit exceeded")


result = run([("SET", 250), ("ADD", 10), ("STORE", 0), ("HALT", 0)])
print("memory[0]:", result[0])
assert result == [4, 0, 0, 0, 0, 0, 0, 0]
