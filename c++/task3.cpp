#include <iostream>
using namespace std;

class BankAccount {
    int accountNumber;
    float balance;

public:
    void setData();
    void deposit(float amount);
    void withdraw(float amount);
    void display();
};

// Member functions defined outside the class

void BankAccount::setData() {
    cout << "Enter Account Number: ";
    cin >> accountNumber;

    cout << "Enter Initial Balance: ";
    cin >> balance;
}

void BankAccount::deposit(float amount) {
    balance = balance + amount;
}

void BankAccount::withdraw(float amount) {
    if (amount <= balance) {
        balance = balance - amount;
    } else {
        cout << "Insufficient Balance!" << endl;
    }
}

void BankAccount::display() {
    cout << "Account Number: " << accountNumber << endl;
    cout << "Final Balance: " << balance << endl;
}

int main() {
    BankAccount b;

    b.setData();

    b.deposit(5000);
    b.withdraw(2000);

    b.display();

    return 0;
}