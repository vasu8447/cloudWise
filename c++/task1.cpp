# write a program to find sum of n natural using refrence variable
#include <iostream>
using namespace std;

int main() {
    int n, sum = 0;

    cout << "Enter n: ";
    cin >> n;

    int &ref = n;   // Reference variable

    for (int i = 1; i <= ref; i++) {
        sum = sum + i;
    }

    cout << "Sum of first " << ref << " natural numbers = " << sum;

    return 0;
}