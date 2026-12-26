class BankAccount {
    // Instance variables
    int accountNo;
    String holderName;
    double balance;

    // Constructor
    BankAccount(int accountNo, String holderName, double balance) {
        this.accountNo = accountNo;
        this.holderName = holderName;
        this.balance = balance;
    }

    // Instance method to deposit money
    void deposit(double amount) {
        balance = balance + amount;
        System.out.println("Deposited: " + amount);
    }

    // Instance method to withdraw money
    void withdraw(double amount) {
        if (amount > balance) {
            System.out.println("Withdrawal failed: Insufficient balance.");
        } else {
            balance = balance - amount;
            System.out.println("Withdrawn: " + amount);
        }
    }

    // Instance method to display balance
    void displayBalance() {
        System.out.println("Account No: " + accountNo);
        System.out.println("Holder Name: " + holderName);
        System.out.println("Balance: " + balance);
        System.out.println("-------------------------");
    }

    // Static method
    static void bankInfo() {
        System.out.println("Bank Name: ABC Bank");
        System.out.println("Banking Information: We provide savings, deposits, withdrawals, and other banking services.");
        System.out.println();
    }
}

public class Main {
    public static void main(String[] args) {

        // Calling static method
        BankAccount.bankInfo();

        // Creating two BankAccount objects
        BankAccount account1 = new BankAccount(101, "Rahul", 5000);
        BankAccount account2 = new BankAccount(102, "Priya", 8000);

        // Account 1 transactions
        System.out.println("Account 1:");
        account1.deposit(2000);
        account1.withdraw(1500);
        account1.displayBalance();

        // Account 2 transactions
        System.out.println("Account 2:");
        account2.deposit(1000);
        account2.withdraw(10000);  // Insufficient balance
        account2.displayBalance();
    }
}